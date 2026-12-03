import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getCustomers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const custRes = await pool.query(`
      SELECT c.*,
        COUNT(DISTINCT sr.id) as total_orders,
        COALESCE(SUM(sr.total_amount_usd), 0) as lifetime_spent_usd
      FROM customers c
      LEFT JOIN sales_records sr ON c.id = sr.customer_id
      WHERE c.farm_id = $1
      GROUP BY c.id
      ORDER BY lifetime_spent_usd DESC, c.company_name ASC
    `, [farmId]);

    res.json({ success: true, customers: custRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createCustomer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farm_id, company_name, contact_name, phone, email, physical_address, customer_type, payment_terms } = req.body;

    const newCust = await pool.query(`
      INSERT INTO customers (
        farm_id, company_name, contact_name, phone, email,
        physical_address, customer_type, payment_terms
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      farm_id, company_name, contact_name || null, phone || null,
      email || null, physical_address || null, customer_type || 'wholesaler',
      payment_terms || 'cash_on_delivery'
    ]);

    res.status(201).json({ success: true, customer: newCust.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSales = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const salesRes = await pool.query(`
      SELECT 
        sr.*,
        c.company_name as customer_name,
        c.contact_name,
        pb.batch_number
      FROM sales_records sr
      JOIN customers c ON sr.customer_id = c.id
      LEFT JOIN produce_batches pb ON sr.batch_id = pb.id
      WHERE sr.farm_id = $1
      ORDER BY sr.sale_date DESC, sr.created_at DESC
    `, [farmId]);

    res.json({ success: true, sales: salesRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordSale = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const {
      farm_id, customer_id, batch_id, sale_date, product_name,
      quantity, unit, unit_price_usd, currency_paid, exchange_rate_used,
      payment_status, payment_method, delivery_status, notes
    } = req.body;

    await client.query('BEGIN');

    const qty = parseFloat(quantity);
    const unitPrice = parseFloat(unit_price_usd);
    const totalAmountUSD = qty * unitPrice;
    const rate = parseFloat(exchange_rate_used || 28.50);

    // Resolve batch_id cleanly whether client sent produce_batches.id or harvests.id
    let resolvedBatchId: string | null = null;
    if (batch_id) {
      const batchLookup = await client.query(
        'SELECT id FROM produce_batches WHERE (id = $1 OR harvest_id = $1) AND farm_id = $2 LIMIT 1',
        [batch_id, farm_id]
      );
      resolvedBatchId = batchLookup.rows[0]?.id || null;
    }

    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    // 1. Insert sales record
    const saleRes = await client.query(`
      INSERT INTO sales_records (
        farm_id, customer_id, batch_id, invoice_number, sale_date,
        product_name, quantity, unit, unit_price_usd, total_amount_usd,
        currency_paid, exchange_rate_used, payment_status, payment_method,
        delivery_status, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *
    `, [
      farm_id, customer_id, resolvedBatchId, invoiceNumber, sale_date || new Date(),
      product_name, qty, unit, unitPrice, totalAmountUSD,
      currency_paid || 'USD', rate, payment_status || 'paid',
      payment_method || 'bank_transfer', delivery_status || 'delivered', notes || null
    ]);

    // 2. Interconnection: If sale was linked to a produce batch, deduct batch remaining quantity in kg
    if (resolvedBatchId) {
      const normalizedUnit = String(unit || 'kg').toLowerCase();
      let deductKg = qty;
      if (normalizedUnit.includes('tonne') || normalizedUnit === 't' || normalizedUnit === 'mt') {
        deductKg = qty * 1000;
      } else if (normalizedUnit.includes('50kg')) {
        deductKg = qty * 50;
      } else if (normalizedUnit.includes('crate') || normalizedUnit.includes('pocket')) {
        deductKg = qty * 10;
      }
      await client.query(`
        UPDATE produce_batches
        SET remaining_quantity_kg = GREATEST(0, remaining_quantity_kg - $1)
        WHERE id = $2
      `, [deductKg, resolvedBatchId]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, sale: saleRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};
