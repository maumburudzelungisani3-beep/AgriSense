import { FieldDef } from './RecordEditor';

/** Edit-form field definitions for each editable record type. Option values mirror DB CHECK constraints. */

const opts = (...values: string[]) => values.map(v => ({ value: v, label: v.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) }));

export const FARM_FIELDS: FieldDef[] = [
  { name: 'name', label: 'Farm name', required: true },
  { name: 'registration_number', label: 'Registration number' },
  { name: 'farm_type', label: 'Farm type', type: 'select', required: true, options: opts('crop', 'livestock', 'mixed', 'horticulture', 'dairy', 'poultry') },
  { name: 'province', label: 'Province', required: true },
  { name: 'district', label: 'District', required: true },
  { name: 'ward', label: 'Ward' },
  { name: 'address', label: 'Address' },
  { name: 'latitude', label: 'Latitude', type: 'number', required: true },
  { name: 'longitude', label: 'Longitude', type: 'number', required: true },
  { name: 'total_area_hectares', label: 'Total area (ha)', type: 'number', required: true },
  { name: 'status', label: 'Status', type: 'select', options: opts('active', 'inactive') },
  { name: 'description', label: 'Description', type: 'textarea' },
];

export const PARCEL_FIELDS: FieldDef[] = [
  { name: 'parcel_code', label: 'Parcel code', required: true },
  { name: 'name', label: 'Parcel name', required: true },
  { name: 'area_hectares', label: 'Area (ha)', type: 'number', required: true },
  { name: 'soil_type', label: 'Soil type' },
  { name: 'slope', label: 'Slope' },
  { name: 'irrigation_type', label: 'Irrigation', type: 'select', options: opts('rainfed', 'center_pivot', 'drip', 'overhead_sprinkler', 'flood', 'furrow') },
  { name: 'current_status', label: 'Status', type: 'select', options: opts('idle', 'prepared', 'planted', 'harvested', 'fallow') },
];

export const CROP_CYCLE_FIELDS: FieldDef[] = [
  { name: 'planting_date', label: 'Planting date', type: 'date', required: true },
  { name: 'expected_harvest_date', label: 'Expected harvest date', type: 'date' },
  { name: 'actual_harvest_date', label: 'Actual harvest date', type: 'date' },
  { name: 'planting_density_per_ha', label: 'Plant density (per ha)', type: 'number' },
  { name: 'target_yield_tonnes', label: 'Target yield (t)', type: 'number' },
  { name: 'current_stage', label: 'Growth stage', type: 'select', options: opts('land_preparation', 'germination', 'vegetative', 'flowering_tasseling', 'fruiting_harvest', 'ripening_curing', 'maturity', 'harvested') },
  { name: 'status', label: 'Status', type: 'select', required: true, options: opts('planted', 'growing', 'harvesting', 'completed', 'failed') },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

export const SOIL_TEST_FIELDS: FieldDef[] = [
  { name: 'test_date', label: 'Test date', type: 'date', required: true },
  { name: 'laboratory_name', label: 'Laboratory' },
  { name: 'ph_level', label: 'pH', type: 'number' },
  { name: 'nitrogen_ppm', label: 'Nitrogen (ppm)', type: 'number' },
  { name: 'phosphorus_ppm', label: 'Phosphorus (ppm)', type: 'number' },
  { name: 'potassium_ppm', label: 'Potassium (ppm)', type: 'number' },
  { name: 'organic_matter_pct', label: 'Organic matter (%)', type: 'number' },
  { name: 'zinc_ppm', label: 'Zinc (ppm)', type: 'number' },
  { name: 'electrical_conductivity', label: 'Electrical conductivity', type: 'number' },
  { name: 'recommendation_notes', label: 'Recommendations', type: 'textarea' },
];

export const LIVESTOCK_FIELDS: FieldDef[] = [
  { name: 'tag_number', label: 'Tag number', required: true },
  { name: 'species', label: 'Species', type: 'select', required: true, options: opts('cattle', 'goat', 'sheep', 'pig', 'poultry', 'dairy') },
  { name: 'breed', label: 'Breed' },
  { name: 'gender', label: 'Gender', type: 'select', options: opts('male', 'female') },
  { name: 'birth_date', label: 'Birth date', type: 'date' },
  { name: 'current_weight_kg', label: 'Weight (kg)', type: 'number' },
  { name: 'health_status', label: 'Health status', type: 'select', required: true, options: opts('healthy', 'sick', 'quarantined', 'sold', 'deceased') },
  { name: 'current_pen', label: 'Pen / paddock' },
  { name: 'acquisition_type', label: 'Acquisition', type: 'select', options: opts('born_on_farm', 'purchased', 'gift', 'transfer') },
  { name: 'acquisition_date', label: 'Acquisition date', type: 'date' },
  { name: 'purchase_price_usd', label: 'Purchase price (USD)', type: 'number' },
  { name: 'mother_tag', label: 'Mother tag' },
  { name: 'father_tag', label: 'Father tag' },
];

export const INVENTORY_ITEM_FIELDS: FieldDef[] = [
  { name: 'item_name', label: 'Item name', required: true },
  { name: 'sku', label: 'SKU' },
  { name: 'unit', label: 'Unit', required: true },
  { name: 'reorder_level', label: 'Reorder level', type: 'number' },
  { name: 'unit_cost_usd', label: 'Unit cost (USD)', type: 'number' },
  { name: 'storage_location', label: 'Storage location' },
];

export const SUPPLIER_FIELDS: FieldDef[] = [
  { name: 'name', label: 'Supplier name', required: true },
  { name: 'contact_person', label: 'Contact person' },
  { name: 'phone', label: 'Phone' },
  { name: 'email', label: 'Email' },
  { name: 'address', label: 'Address' },
  { name: 'products_supplied', label: 'Products supplied', type: 'textarea' },
  { name: 'rating', label: 'Rating (0-5)', type: 'number', step: '0.1' },
];

export const WAREHOUSE_FIELDS: FieldDef[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'facility_type', label: 'Facility type', type: 'select', options: opts('silo', 'cold_storage', 'shed', 'warehouse', 'barn', 'packhouse') },
  { name: 'capacity_tonnes', label: 'Capacity (t)', type: 'number' },
  { name: 'current_utilization_pct', label: 'Utilisation (%)', type: 'number' },
  { name: 'address_location', label: 'Location' },
  { name: 'manager_name', label: 'Manager' },
];

export const MACHINERY_FIELDS: FieldDef[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'equipment_type', label: 'Equipment type', type: 'select', options: opts('tractor', 'harvester', 'planter', 'sprayer', 'plough', 'trailer', 'irrigation_pump', 'vehicle', 'generator', 'other') },
  { name: 'model', label: 'Model' },
  { name: 'serial_number', label: 'Serial number' },
  { name: 'year_of_manufacture', label: 'Year of manufacture', type: 'number', step: '1' },
  { name: 'purchase_date', label: 'Purchase date', type: 'date' },
  { name: 'purchase_price_usd', label: 'Purchase price (USD)', type: 'number' },
  { name: 'operating_hours', label: 'Operating hours', type: 'number' },
  { name: 'fuel_type', label: 'Fuel type', type: 'select', options: opts('diesel', 'petrol', 'electric', 'none') },
  { name: 'current_condition', label: 'Condition', type: 'select', options: opts('excellent', 'good', 'needs_service', 'under_repair', 'decommissioned') },
  { name: 'next_service_due_hours', label: 'Next service due (hours)', type: 'number' },
  { name: 'next_service_due_date', label: 'Next service due (date)', type: 'date' },
];

export const WORKER_FIELDS: FieldDef[] = [
  { name: 'full_name', label: 'Full name', required: true },
  { name: 'national_id', label: 'National ID' },
  { name: 'phone', label: 'Phone' },
  { name: 'role_title', label: 'Role / title' },
  { name: 'employment_type', label: 'Employment type', type: 'select', options: opts('permanent', 'seasonal', 'casual') },
  { name: 'daily_rate_usd', label: 'Daily rate (USD)', type: 'number' },
  { name: 'monthly_salary_usd', label: 'Monthly salary (USD)', type: 'number' },
  { name: 'date_hired', label: 'Date hired', type: 'date' },
  { name: 'emergency_contact', label: 'Emergency contact' },
  { name: 'status', label: 'Status', type: 'select', options: opts('active', 'on_leave', 'inactive', 'terminated') },
];

export const TASK_FIELDS: FieldDef[] = [
  { name: 'title', label: 'Title', required: true },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'category', label: 'Category' },
  { name: 'priority', label: 'Priority', type: 'select', options: opts('urgent', 'high', 'medium', 'low') },
  { name: 'due_date', label: 'Due date', type: 'date' },
  { name: 'status', label: 'Status', type: 'select', options: opts('pending', 'in_progress', 'completed', 'cancelled') },
  { name: 'completed_notes', label: 'Completion notes', type: 'textarea' },
];

export const CUSTOMER_FIELDS: FieldDef[] = [
  { name: 'company_name', label: 'Company / name', required: true },
  { name: 'contact_name', label: 'Contact person' },
  { name: 'phone', label: 'Phone' },
  { name: 'email', label: 'Email' },
  { name: 'physical_address', label: 'Address' },
  { name: 'customer_type', label: 'Customer type', type: 'select', options: opts('retailer', 'wholesaler', 'parastatal', 'processor', 'exporter', 'individual') },
  { name: 'payment_terms', label: 'Payment terms', type: 'select', options: opts('cash_on_delivery', 'immediate_transfer', '7_days_net', '14_days_net', '30_days_net') },
];

export const EXPENSE_FIELDS: FieldDef[] = [
  { name: 'expense_date', label: 'Date', type: 'date', required: true },
  { name: 'category', label: 'Category', type: 'select', required: true, options: opts('fertilizer', 'seeds', 'chemicals', 'labour', 'fuel', 'electricity_zinwa', 'machinery_maintenance', 'veterinary', 'transport', 'other') },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'amount_usd', label: 'Amount (USD) — ZiG is recalculated at the original exchange rate', type: 'number', required: true },
  { name: 'payment_method', label: 'Payment method', type: 'select', options: opts('cash', 'bank_transfer', 'ecocash', 'zipit', 'cheque', 'credit') },
];

export const SALE_FIELDS: FieldDef[] = [
  { name: 'sale_date', label: 'Sale date', type: 'date', required: true },
  { name: 'product_name', label: 'Product', required: true },
  { name: 'quantity', label: 'Quantity', type: 'number', required: true },
  { name: 'unit', label: 'Unit' },
  { name: 'unit_price_usd', label: 'Unit price (USD) — total is recalculated', type: 'number', required: true },
  { name: 'payment_status', label: 'Payment status', type: 'select', options: opts('paid', 'partial', 'unpaid') },
  { name: 'payment_method', label: 'Payment method', type: 'select', options: opts('cash', 'bank_transfer', 'ecocash', 'zipit', 'cheque', 'credit') },
  { name: 'delivery_status', label: 'Delivery status', type: 'select', options: opts('pending', 'dispatched', 'delivered') },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

export const HARVEST_FIELDS: FieldDef[] = [
  { name: 'harvest_date', label: 'Harvest date', type: 'date', required: true },
  { name: 'quantity_kg', label: 'Quantity (kg)', type: 'number', required: true },
  { name: 'measurement_unit', label: 'Unit' },
  { name: 'quality_grade', label: 'Quality grade' },
  { name: 'post_harvest_loss_kg', label: 'Post-harvest loss (kg)', type: 'number' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];
