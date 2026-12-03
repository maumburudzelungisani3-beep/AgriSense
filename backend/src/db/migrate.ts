import pool from '../config/db';

export const runMigrations = async () => {
  const client = await pool.connect();
  try {
    console.log('🌱 Starting database migrations for AgriSense AI...');

    // Enable optional PostGIS extension if installed on host PostgreSQL
    try {
      await client.query(`CREATE EXTENSION IF NOT EXISTS "postgis";`);
    } catch {
      console.warn('ℹ️ PostGIS extension not installed on this PostgreSQL server — continuing with JSONB GeoJSON storage.');
    }

    await client.query('BEGIN');

    // Enable UUID extension
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    // 1. Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        national_id VARCHAR(50),
        avatar_url TEXT,
        role VARCHAR(50) NOT NULL DEFAULT 'farm_owner' CHECK (role IN ('farm_owner', 'farm_manager', 'field_worker', 'extension_officer', 'compliance_auditor')),
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Farms table
    await client.query(`
      CREATE TABLE IF NOT EXISTS farms (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        registration_number VARCHAR(100),
        province VARCHAR(100) NOT NULL,
        district VARCHAR(100) NOT NULL,
        ward VARCHAR(100),
        address TEXT,
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        total_area_hectares NUMERIC(10, 2) NOT NULL,
        farm_type VARCHAR(50) NOT NULL DEFAULT 'mixed' CHECK (farm_type IN ('crop', 'livestock', 'mixed', 'horticulture', 'dairy', 'poultry')),
        description TEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Farm Memberships (RBAC per farm)
    await client.query(`
      CREATE TABLE IF NOT EXISTS farm_members (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(50) NOT NULL CHECK (role IN ('farm_owner', 'farm_manager', 'field_worker', 'extension_officer', 'compliance_auditor')),
        permissions JSONB DEFAULT '[]'::jsonb,
        joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (farm_id, user_id)
      );
    `);

    // 4. Parcels / Fields
    await client.query(`
      CREATE TABLE IF NOT EXISTS parcels (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        parcel_code VARCHAR(50) NOT NULL,
        name VARCHAR(255) NOT NULL,
        area_hectares NUMERIC(10, 2) NOT NULL,
        soil_type VARCHAR(100),
        slope VARCHAR(50),
        boundary_geojson JSONB,
        centroid_lat NUMERIC(10, 7),
        centroid_lng NUMERIC(10, 7),
        irrigation_type VARCHAR(50) DEFAULT 'rainfed',
        current_status VARCHAR(50) DEFAULT 'idle',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. Growing Seasons
    await client.query(`
      CREATE TABLE IF NOT EXISTS growing_seasons (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        season_year VARCHAR(20) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT FALSE,
        rainfall_pattern VARCHAR(100),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 6. Crops & Crop Varieties
    await client.query(`
      CREATE TABLE IF NOT EXISTS crops (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) NOT NULL,
        scientific_name VARCHAR(150),
        category VARCHAR(50) NOT NULL,
        default_growth_duration_days INT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS crop_varieties (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        crop_id UUID NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
        variety_name VARCHAR(100) NOT NULL,
        maturity_days INT NOT NULL,
        drought_tolerance VARCHAR(50),
        disease_resistances TEXT,
        recommended_regions TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. Crop Cycles (Actual planting on a parcel)
    await client.query(`
      CREATE TABLE IF NOT EXISTS crop_cycles (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
        crop_id UUID NOT NULL REFERENCES crops(id) ON DELETE RESTRICT,
        variety_id UUID REFERENCES crop_varieties(id) ON DELETE SET NULL,
        season_id UUID NOT NULL REFERENCES growing_seasons(id) ON DELETE CASCADE,
        planting_date DATE NOT NULL,
        expected_harvest_date DATE NOT NULL,
        actual_harvest_date DATE,
        planting_density_per_ha NUMERIC(10, 2),
        target_yield_tonnes NUMERIC(10, 2),
        current_stage VARCHAR(50) NOT NULL DEFAULT 'emerging',
        status VARCHAR(50) NOT NULL DEFAULT 'growing' CHECK (status IN ('planted', 'growing', 'harvesting', 'completed', 'failed')),
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 8. Suppliers & Inventory Categories
    await client.query(`
      CREATE TABLE IF NOT EXISTS inventory_categories (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT
      );

      CREATE TABLE IF NOT EXISTS suppliers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        contact_person VARCHAR(150),
        phone VARCHAR(50),
        email VARCHAR(100),
        address TEXT,
        products_supplied TEXT,
        rating NUMERIC(3, 1) DEFAULT 5.0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 9. Inventory Items & Transactions
    await client.query(`
      CREATE TABLE IF NOT EXISTS inventory_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        category_id UUID NOT NULL REFERENCES inventory_categories(id) ON DELETE RESTRICT,
        item_name VARCHAR(255) NOT NULL,
        sku VARCHAR(100),
        current_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
        unit VARCHAR(50) NOT NULL,
        reorder_level NUMERIC(12, 2) NOT NULL DEFAULT 10,
        unit_cost_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
        unit_cost_zig NUMERIC(12, 2) NOT NULL DEFAULT 0,
        supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
        storage_location VARCHAR(150),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS inventory_transactions (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
        transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('purchase', 'usage', 'adjustment', 'transfer', 'loss')),
        quantity NUMERIC(12, 2) NOT NULL,
        unit_price_usd NUMERIC(10, 2),
        total_amount_usd NUMERIC(12, 2),
        transaction_date DATE NOT NULL,
        reference_type VARCHAR(50),
        reference_id UUID,
        performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 10. Farm Workers & Attendance
    await client.query(`
      CREATE TABLE IF NOT EXISTS workers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        full_name VARCHAR(255) NOT NULL,
        national_id VARCHAR(50),
        phone VARCHAR(50),
        role_title VARCHAR(100) NOT NULL,
        employment_type VARCHAR(50) NOT NULL DEFAULT 'permanent' CHECK (employment_type IN ('permanent', 'seasonal', 'casual')),
        daily_rate_usd NUMERIC(10, 2) DEFAULT 0,
        monthly_salary_usd NUMERIC(10, 2) DEFAULT 0,
        date_hired DATE NOT NULL,
        emergency_contact VARCHAR(100),
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS attendance_records (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        check_in_time TIME,
        check_out_time TIME,
        hours_worked NUMERIC(4, 2) DEFAULT 8.0,
        overtime_hours NUMERIC(4, 2) DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'on_leave', 'half_day')),
        notes TEXT,
        UNIQUE (worker_id, date)
      );
    `);

    // 11. Machinery & Maintenance
    await client.query(`
      CREATE TABLE IF NOT EXISTS machinery (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        equipment_type VARCHAR(100) NOT NULL,
        model VARCHAR(100),
        serial_number VARCHAR(100),
        year_of_manufacture INT,
        purchase_date DATE,
        purchase_price_usd NUMERIC(12, 2) DEFAULT 0,
        operating_hours NUMERIC(10, 2) DEFAULT 0,
        fuel_type VARCHAR(50) DEFAULT 'diesel',
        current_condition VARCHAR(50) NOT NULL DEFAULT 'good' CHECK (current_condition IN ('excellent', 'good', 'needs_service', 'under_repair', 'decommissioned')),
        next_service_due_hours NUMERIC(10, 2),
        next_service_due_date DATE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS machinery_maintenance (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        machinery_id UUID NOT NULL REFERENCES machinery(id) ON DELETE CASCADE,
        service_type VARCHAR(100) NOT NULL,
        service_date DATE NOT NULL,
        service_provider VARCHAR(150),
        cost_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
        cost_zig NUMERIC(12, 2) NOT NULL DEFAULT 0,
        operating_hours_at_service NUMERIC(10, 2),
        parts_replaced TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS fuel_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        machinery_id UUID NOT NULL REFERENCES machinery(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        quantity_litres NUMERIC(8, 2) NOT NULL,
        cost_usd NUMERIC(8, 2) NOT NULL,
        operating_hours_reading NUMERIC(10, 2),
        operator_name VARCHAR(150),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 12. Farm Tasks
    await client.query(`
      CREATE TABLE IF NOT EXISTS farm_tasks (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        parcel_id UUID REFERENCES parcels(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(50) NOT NULL DEFAULT 'general',
        assigned_to_worker_id UUID REFERENCES workers(id) ON DELETE SET NULL,
        priority VARCHAR(50) NOT NULL DEFAULT 'medium' CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
        due_date DATE NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
        completion_date DATE,
        completed_notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 13. Crop Activities (Linking inventory, machinery, labour, parcel)
    await client.query(`
      CREATE TABLE IF NOT EXISTS crop_activities (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(id) ON DELETE CASCADE,
        parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
        activity_type VARCHAR(50) NOT NULL,
        activity_date DATE NOT NULL,
        description TEXT,
        quantity_applied NUMERIC(10, 2),
        unit VARCHAR(50),
        input_item_id UUID REFERENCES inventory_items(id) ON DELETE SET NULL,
        machinery_id UUID REFERENCES machinery(id) ON DELETE SET NULL,
        labour_hours NUMERIC(6, 2) DEFAULT 0,
        cost_usd NUMERIC(10, 2) DEFAULT 0,
        cost_zig NUMERIC(12, 2) DEFAULT 0,
        performed_by_worker_id UUID REFERENCES workers(id) ON DELETE SET NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'completed',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 14. Crop Observations & Soil Tests
    await client.query(`
      CREATE TABLE IF NOT EXISTS crop_observations (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(id) ON DELETE CASCADE,
        observation_date DATE NOT NULL,
        stage VARCHAR(50),
        health_score INT DEFAULT 8,
        pest_observed VARCHAR(150),
        disease_observed VARCHAR(150),
        weed_pressure VARCHAR(50),
        photo_url TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS soil_tests (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
        test_date DATE NOT NULL,
        laboratory_name VARCHAR(150),
        ph_level NUMERIC(4, 2) NOT NULL,
        nitrogen_ppm NUMERIC(6, 2),
        phosphorus_ppm NUMERIC(6, 2),
        potassium_ppm NUMERIC(6, 2),
        organic_matter_pct NUMERIC(4, 2),
        zinc_ppm NUMERIC(6, 2),
        electrical_conductivity NUMERIC(6, 2),
        recommendation_notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 15. AI Crop Disease Scans
    await client.query(`
      CREATE TABLE IF NOT EXISTS disease_scans (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        parcel_id UUID REFERENCES parcels(id) ON DELETE SET NULL,
        crop_name VARCHAR(100) NOT NULL,
        image_url TEXT NOT NULL,
        ai_detected_disease VARCHAR(200) NOT NULL,
        confidence_percentage NUMERIC(5, 2) NOT NULL,
        symptoms TEXT,
        possible_causes TEXT,
        chemical_treatment TEXT,
        organic_treatment TEXT,
        prevention_protocol TEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'suspected' CHECK (status IN ('suspected', 'confirmed', 'resolved')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 16. Livestock Animals & Management
    await client.query(`
      CREATE TABLE IF NOT EXISTS livestock_animals (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        tag_number VARCHAR(100) NOT NULL,
        species VARCHAR(50) NOT NULL CHECK (species IN ('cattle', 'goat', 'sheep', 'pig', 'poultry', 'dairy')),
        breed VARCHAR(100) NOT NULL,
        birth_date DATE,
        gender VARCHAR(20) NOT NULL,
        current_weight_kg NUMERIC(8, 2),
        acquisition_type VARCHAR(50) DEFAULT 'born_on_farm',
        acquisition_date DATE NOT NULL,
        purchase_price_usd NUMERIC(10, 2) DEFAULT 0,
        mother_tag VARCHAR(100),
        father_tag VARCHAR(100),
        health_status VARCHAR(50) NOT NULL DEFAULT 'healthy' CHECK (health_status IN ('healthy', 'sick', 'quarantined', 'sold', 'deceased')),
        current_pen VARCHAR(100),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (farm_id, tag_number)
      );

      CREATE TABLE IF NOT EXISTS livestock_health (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        animal_id UUID NOT NULL REFERENCES livestock_animals(id) ON DELETE CASCADE,
        event_type VARCHAR(50) NOT NULL CHECK (event_type IN ('vaccination', 'deworming', 'treatment', 'checkup')),
        event_date DATE NOT NULL,
        medication_name VARCHAR(150) NOT NULL,
        dosage VARCHAR(100),
        administered_by VARCHAR(150),
        withdrawal_period_days INT DEFAULT 0,
        withdrawal_end_date DATE,
        cost_usd NUMERIC(10, 2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS livestock_production (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        animal_id UUID REFERENCES livestock_animals(id) ON DELETE SET NULL,
        production_type VARCHAR(50) NOT NULL,
        record_date DATE NOT NULL,
        quantity NUMERIC(10, 2) NOT NULL,
        quality_grade VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 17. Warehouses & Produce Batches & Harvests
    await client.query(`
      CREATE TABLE IF NOT EXISTS warehouses (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        facility_type VARCHAR(100) NOT NULL,
        capacity_tonnes NUMERIC(10, 2) NOT NULL,
        current_utilization_pct NUMERIC(5, 2) DEFAULT 0,
        address_location TEXT,
        manager_name VARCHAR(150),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS harvests (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        crop_cycle_id UUID NOT NULL REFERENCES crop_cycles(id) ON DELETE RESTRICT,
        parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE RESTRICT,
        harvest_date DATE NOT NULL,
        quantity_kg NUMERIC(12, 2) NOT NULL,
        measurement_unit VARCHAR(50) DEFAULT 'kg',
        quality_grade VARCHAR(50) DEFAULT 'Grade A',
        post_harvest_loss_kg NUMERIC(10, 2) DEFAULT 0,
        storage_warehouse_id UUID REFERENCES warehouses(id) ON DELETE SET NULL,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS produce_batches (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        harvest_id UUID REFERENCES harvests(id) ON DELETE SET NULL,
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        batch_number VARCHAR(100) UNIQUE NOT NULL,
        crop_name VARCHAR(100) NOT NULL,
        variety_name VARCHAR(100),
        harvest_date DATE NOT NULL,
        initial_quantity_kg NUMERIC(12, 2) NOT NULL,
        remaining_quantity_kg NUMERIC(12, 2) NOT NULL,
        qr_code_identifier VARCHAR(150) UNIQUE NOT NULL,
        traceability_token VARCHAR(255) UNIQUE NOT NULL,
        quality_grade VARCHAR(50) DEFAULT 'Grade A',
        cert_organic BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS storage_transactions (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
        batch_id UUID REFERENCES produce_batches(id) ON DELETE SET NULL,
        item_name VARCHAR(255) NOT NULL,
        transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('check_in', 'check_out', 'spoilage_loss', 'transfer')),
        quantity NUMERIC(12, 2) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        date_recorded DATE NOT NULL,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 18. Customers & Sales & Invoicing
    await client.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        company_name VARCHAR(255) NOT NULL,
        contact_name VARCHAR(150),
        phone VARCHAR(50),
        email VARCHAR(100),
        physical_address TEXT,
        customer_type VARCHAR(50) NOT NULL DEFAULT 'retailer',
        payment_terms VARCHAR(100) DEFAULT 'cash_on_delivery',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sales_records (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
        batch_id UUID REFERENCES produce_batches(id) ON DELETE SET NULL,
        invoice_number VARCHAR(100) UNIQUE NOT NULL,
        sale_date DATE NOT NULL,
        product_name VARCHAR(255) NOT NULL,
        quantity NUMERIC(12, 2) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        unit_price_usd NUMERIC(10, 2) NOT NULL,
        total_amount_usd NUMERIC(12, 2) NOT NULL,
        currency_paid VARCHAR(10) NOT NULL DEFAULT 'USD',
        exchange_rate_used NUMERIC(10, 4) DEFAULT 1.0,
        payment_status VARCHAR(50) NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'partial', 'unpaid')),
        payment_method VARCHAR(50) NOT NULL DEFAULT 'bank_transfer',
        delivery_status VARCHAR(50) NOT NULL DEFAULT 'delivered',
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 19. Expenses & Budgets
    await client.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        parcel_id UUID REFERENCES parcels(id) ON DELETE SET NULL,
        season_id UUID REFERENCES growing_seasons(id) ON DELETE SET NULL,
        expense_date DATE NOT NULL,
        category VARCHAR(50) NOT NULL,
        description TEXT NOT NULL,
        amount_usd NUMERIC(12, 2) NOT NULL,
        amount_zig NUMERIC(14, 2) NOT NULL,
        currency_recorded VARCHAR(10) NOT NULL DEFAULT 'USD',
        exchange_rate_applied NUMERIC(10, 4) DEFAULT 1.0,
        payment_method VARCHAR(50) DEFAULT 'bank_transfer',
        receipt_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS farm_budgets (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        season_id UUID NOT NULL REFERENCES growing_seasons(id) ON DELETE CASCADE,
        budget_name VARCHAR(150) NOT NULL,
        planned_revenue_usd NUMERIC(14, 2) NOT NULL,
        planned_expenses_usd NUMERIC(14, 2) NOT NULL,
        contingency_amount_usd NUMERIC(12, 2) DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        budget_breakdown_json JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 20. Markets & Commodity Prices
    await client.query(`
      CREATE TABLE IF NOT EXISTS market_commodities (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) UNIQUE NOT NULL,
        category VARCHAR(50) NOT NULL,
        standard_unit VARCHAR(50) NOT NULL DEFAULT 'kg'
      );

      CREATE TABLE IF NOT EXISTS market_prices (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        commodity_id UUID NOT NULL REFERENCES market_commodities(id) ON DELETE CASCADE,
        market_name VARCHAR(150) NOT NULL,
        price_min_usd NUMERIC(10, 2) NOT NULL,
        price_max_usd NUMERIC(10, 2) NOT NULL,
        price_average_usd NUMERIC(10, 2) NOT NULL,
        price_average_zig NUMERIC(12, 2) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        recorded_date DATE NOT NULL,
        source_verification VARCHAR(150) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 21. Satellite & Weather & NDVI
    await client.query(`
      CREATE TABLE IF NOT EXISTS satellite_imagery_records (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE CASCADE,
        capture_date DATE NOT NULL,
        satellite_source VARCHAR(100) NOT NULL DEFAULT 'Sentinel-2',
        cloud_cover_pct NUMERIC(5, 2) DEFAULT 0,
        mean_ndvi NUMERIC(4, 3) NOT NULL,
        ndvi_min NUMERIC(4, 3) NOT NULL,
        ndvi_max NUMERIC(4, 3) NOT NULL,
        ndvi_status VARCHAR(50) NOT NULL,
        vegetation_image_url TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS weather_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        record_date DATE NOT NULL,
        temp_max_c NUMERIC(5, 2) NOT NULL,
        temp_min_c NUMERIC(5, 2) NOT NULL,
        rainfall_mm NUMERIC(6, 2) NOT NULL DEFAULT 0,
        humidity_pct NUMERIC(5, 2) NOT NULL,
        wind_speed_kmh NUMERIC(5, 2) NOT NULL,
        et0_reference_evapotranspiration NUMERIC(5, 2),
        solar_radiation_mj NUMERIC(6, 2),
        conditions_summary VARCHAR(150),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (farm_id, record_date)
      );
    `);

    // 22. AI Assistant & Chief Farm Manager
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL DEFAULT 'New Conversation',
        context_category VARCHAR(50) DEFAULT 'general',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS ai_messages (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
        sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('user', 'assistant')),
        content TEXT NOT NULL,
        voice_audio_url TEXT,
        retrieved_farm_data JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS chief_farm_manager_reports (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        report_type VARCHAR(50) NOT NULL CHECK (report_type IN ('daily_briefing', 'weekly_analysis', 'urgent_anomaly_alert')),
        generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        health_score INT NOT NULL DEFAULT 85,
        critical_alerts JSONB DEFAULT '[]'::jsonb,
        prioritized_actions JSONB DEFAULT '[]'::jsonb,
        operational_insights JSONB DEFAULT '[]'::jsonb,
        financial_highlights JSONB DEFAULT '{}'::jsonb,
        weather_advisory JSONB DEFAULT '{}'::jsonb,
        market_intelligence JSONB DEFAULT '{}'::jsonb
      );
    `);

    // 23. Pest Outbreaks & Risk Assessments
    await client.query(`
      CREATE TABLE IF NOT EXISTS pest_alerts (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        pest_name VARCHAR(150) NOT NULL,
        target_crops TEXT NOT NULL,
        severity VARCHAR(50) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
        first_detected_date DATE NOT NULL,
        affected_area_desc TEXT,
        regional_alert_level VARCHAR(50) DEFAULT 'moderate',
        recommended_action TEXT NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'contained', 'resolved')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS risk_assessments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        season_id UUID REFERENCES growing_seasons(id) ON DELETE SET NULL,
        assessment_date DATE NOT NULL,
        drought_risk_level VARCHAR(50) NOT NULL,
        flood_risk_level VARCHAR(50) NOT NULL,
        pest_risk_level VARCHAR(50) NOT NULL,
        financial_liquidity_risk VARCHAR(50) NOT NULL,
        insurance_coverage_notes TEXT,
        disaster_mitigation_plan TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 24. Zimbabwe Agricultural Intelligence (Regions, Tobacco, Contract Farming)
    await client.query(`
      CREATE TABLE IF NOT EXISTS zimbabwe_agro_regions (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        region_code VARCHAR(20) UNIQUE NOT NULL,
        rainfall_range_mm VARCHAR(100) NOT NULL,
        farming_systems TEXT NOT NULL,
        key_crops TEXT NOT NULL,
        livestock_suitability TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tobacco_batches (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        parcel_id UUID REFERENCES parcels(id) ON DELETE SET NULL,
        season_id UUID REFERENCES growing_seasons(id) ON DELETE CASCADE,
        barn_number VARCHAR(50) NOT NULL,
        curing_method VARCHAR(50) NOT NULL DEFAULT 'rocket_barn',
        loading_date DATE NOT NULL,
        curing_start_date DATE NOT NULL,
        curing_end_date DATE,
        temperature_log JSONB DEFAULT '[]'::jsonb,
        final_graded_weight_kg NUMERIC(10, 2) DEFAULT 0,
        grades_breakdown JSONB DEFAULT '{}'::jsonb,
        bales_count INT DEFAULT 0,
        timb_booking_date DATE,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS contract_farming_agreements (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
        season_id UUID REFERENCES growing_seasons(id) ON DELETE CASCADE,
        contractor_name VARCHAR(255) NOT NULL,
        commodity VARCHAR(100) NOT NULL,
        agreed_hectares NUMERIC(10, 2) NOT NULL,
        inputs_advanced_value_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
        delivered_quantity_kg NUMERIC(12, 2) DEFAULT 0,
        gross_payout_usd NUMERIC(12, 2) DEFAULT 0,
        loan_deduction_usd NUMERIC(12, 2) DEFAULT 0,
        net_farmer_payment_usd NUMERIC(12, 2) DEFAULT 0,
        contract_status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (contract_status IN ('active', 'delivered', 'settled', 'disputed')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 25. Learning Center, Consultations & Community
    await client.query(`
      CREATE TABLE IF NOT EXISTS learning_resources (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        media_type VARCHAR(50) NOT NULL DEFAULT 'article',
        author_name VARCHAR(150),
        content_markdown TEXT NOT NULL,
        document_url TEXT,
        tags TEXT,
        is_offline_available BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS consultation_requests (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        farmer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        specialist_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        subject VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        urgency VARCHAR(50) NOT NULL DEFAULT 'medium',
        question_details TEXT NOT NULL,
        parcel_id UUID REFERENCES parcels(id) ON DELETE SET NULL,
        attached_photos JSONB DEFAULT '[]'::jsonb,
        status VARCHAR(50) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'answered', 'closed')),
        rating INT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS consultation_messages (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        request_id UUID NOT NULL REFERENCES consultation_requests(id) ON DELETE CASCADE,
        sender_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        message_text TEXT NOT NULL,
        attachment_url TEXT,
        sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS community_posts (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        content TEXT NOT NULL,
        image_urls JSONB DEFAULT '[]'::jsonb,
        tags TEXT,
        likes_count INT NOT NULL DEFAULT 0,
        comments_count INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS post_comments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        post_id UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        comment_text TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 26. Notifications, Audits & Offline Sync
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_notifications (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        notification_type VARCHAR(50) NOT NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        link_url VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        farm_id UUID REFERENCES farms(id) ON DELETE SET NULL,
        action_type VARCHAR(100) NOT NULL,
        entity_name VARCHAR(100) NOT NULL,
        entity_id UUID,
        details JSONB DEFAULT '{}'::jsonb,
        ip_address VARCHAR(50),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS offline_sync_queue (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        client_uuid VARCHAR(100) NOT NULL,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        farm_id UUID REFERENCES farms(id) ON DELETE CASCADE,
        operation_type VARCHAR(50) NOT NULL,
        table_name VARCHAR(100) NOT NULL,
        record_payload JSONB NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'conflict')),
        error_message TEXT,
        synced_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create helpful performance indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_parcels_farm_id ON parcels(farm_id);
      CREATE INDEX IF NOT EXISTS idx_crop_cycles_parcel ON crop_cycles(parcel_id);
      CREATE INDEX IF NOT EXISTS idx_crop_activities_cycle ON crop_activities(crop_cycle_id);
      CREATE INDEX IF NOT EXISTS idx_inventory_farm ON inventory_items(farm_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_farm ON farm_tasks(farm_id, status);
      CREATE INDEX IF NOT EXISTS idx_sales_farm ON sales_records(farm_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_farm ON expenses(farm_id);
      CREATE INDEX IF NOT EXISTS idx_weather_farm ON weather_logs(farm_id, record_date);
      CREATE INDEX IF NOT EXISTS idx_market_prices_date ON market_prices(recorded_date);
    `);

    await client.query('COMMIT');
    console.log('✅ AgriSense AI Database migrations executed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
};

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
