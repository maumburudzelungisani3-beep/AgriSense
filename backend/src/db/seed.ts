import bcrypt from 'bcryptjs';
import pool from '../config/db';

export const seedDatabase = async () => {
  const client = await pool.connect();
  try {
    console.log('🌾 Seeding AgriSense AI database with rich agricultural data...');
    await client.query('BEGIN');

    // 1. Password hashing
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123!', salt);

    // 2. Insert Users
    const usersRes = await client.query(`
      INSERT INTO users (email, password_hash, full_name, phone, national_id, role, is_active)
      VALUES 
        ('owner@agrisense.co.zw', $1, 'Farai Mandaza', '+263 77 212 3456', '63-123456-X-48', 'farm_owner', TRUE),
        ('manager@agrisense.co.zw', $1, 'Tatenda Chitiyo', '+263 77 345 6789', '42-987654-Y-21', 'farm_manager', TRUE),
        ('worker@agrisense.co.zw', $1, 'Blessing Moyo', '+263 71 890 1234', '08-456789-Z-12', 'field_worker', TRUE),
        ('officer@agrisense.co.zw', $1, 'Dr. Nyasha Gumbo', '+263 73 567 8901', '29-112233-W-04', 'extension_officer', TRUE),
        ('auditor@agrisense.co.zw', $1, 'Ruvimbo Makoni', '+263 77 654 3210', '15-778899-K-88', 'compliance_auditor', TRUE)
      ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
      RETURNING id, email, role;
    `, [passwordHash]);

    const ownerId = usersRes.rows.find(u => u.email === 'owner@agrisense.co.zw')?.id;
    const managerId = usersRes.rows.find(u => u.email === 'manager@agrisense.co.zw')?.id;
    const workerUserId = usersRes.rows.find(u => u.email === 'worker@agrisense.co.zw')?.id;

    // 3. Insert Agro Regions
    await client.query(`
      INSERT INTO zimbabwe_agro_regions (region_code, rainfall_range_mm, farming_systems, key_crops, livestock_suitability)
      VALUES
        ('Region I', '> 1000mm/year', 'Specialized & Diversified: Tea, Coffee, Deciduous fruits, Macadamia, Intensive Forestry', 'Tea, Coffee, Forestry, Horticulture', 'Dairy, Intensive Cattle'),
        ('Region IIa', '750 - 1000mm/year', 'Intensive Farming: Commercial Maize, Tobacco, Wheat, Soya, Horticulture', 'Maize, Flue-cured Tobacco, Soybeans, Seed Maize, Wheat', 'Intensive Beef, Dairy, Poultry, Piggery'),
        ('Region IIb', '700 - 900mm/year', 'Sub-Intensive: Similar to IIa with more severe mid-season dry spells', 'Maize, Tobacco, Groundnuts, Sunflower, Soya', 'Beef Cattle, Dairy, Small Ruminants'),
        ('Region III', '650 - 800mm/year', 'Semi-Intensive: Marginal for maize, ideal for drought-tolerant crops', 'Sorghum, Pearl Millet, Sunflower, Cotton, Soya, Groundnuts', 'Semi-Intensive Beef, Goats, Sheep'),
        ('Region IV', '450 - 650mm/year', 'Semi-Extensive: Livestock production with drought-resistant grain feeds', 'Sorghum, Finger Millet, Cowpeas, Sesame, Sweet Potatoes', 'Extensive Ranching, Drought-Tolerant Beef (Mashona/Tuli), Goats'),
        ('Region V', '< 450mm/year', 'Extensive: Cattle ranching, game ranching, irrigation agriculture', 'Sugarcane (irrigated), Citrus (irrigated), Cotton, Millet', 'Extensive Ranching, Wildlife Conservation, Boer Goats')
      ON CONFLICT (region_code) DO NOTHING;
    `);

    // 4. Insert Primary Farm
    const farmRes = await client.query(`
      INSERT INTO farms (owner_id, name, registration_number, province, district, ward, address, latitude, longitude, total_area_hectares, farm_type, description, status)
      VALUES (
        $1,
        'Mazowe Citrus & Grain Estate',
        'AGR-ZW-2024-MZ09',
        'Mashonaland Central',
        'Mazowe District',
        'Ward 14 (Concession Valley)',
        'Plot 42 Glendale Road, Mazowe',
        -17.5250000,
        30.9750000,
        450.00,
        'mixed',
        'A premier integrated commercial farm combining high-yield maize, export Virginia tobacco, commercial soybeans, pivot horticulture and Brahman beef cattle.',
        'active'
      )
      RETURNING id;
    `, [ownerId]);
    const farmId = farmRes.rows[0].id;

    // Farm Memberships
    await client.query(`
      INSERT INTO farm_members (farm_id, user_id, role, permissions)
      VALUES 
        ($1, $2, 'farm_owner', '["all"]'::jsonb),
        ($1, $3, 'farm_manager', '["manage_crops", "manage_livestock", "manage_tasks", "view_finances", "manage_inventory"]'::jsonb)
      ON CONFLICT (farm_id, user_id) DO NOTHING;
    `, [farmId, ownerId, managerId]);

    // 5. Growing Seasons
    const seasonRes = await client.query(`
      INSERT INTO growing_seasons (farm_id, name, season_year, start_date, end_date, is_active, rainfall_pattern)
      VALUES 
        ($1, '2025/2026 Summer Main Season', '2025/2026', '2025-10-15', '2026-05-30', TRUE, 'Normal to Above Normal (El Niño neutral)'),
        ($1, '2024/2025 Summer Crop Season', '2024/2025', '2024-10-20', '2025-05-25', FALSE, 'Below Normal (Mid-season drought spell)')
      RETURNING id, name;
    `, [farmId]);
    const currentSeasonId = seasonRes.rows[0].id;
    const pastSeasonId = seasonRes.rows[1].id;

    // 6. Parcels with realistic GeoJSON polygon boundaries
    const parcel1Geo = JSON.stringify({
      type: "Polygon",
      coordinates: [[
        [30.9720, -17.5220],
        [30.9780, -17.5220],
        [30.9780, -17.5280],
        [30.9720, -17.5280],
        [30.9720, -17.5220]
      ]]
    });

    const parcel2Geo = JSON.stringify({
      type: "Polygon",
      coordinates: [[
        [30.9790, -17.5230],
        [30.9840, -17.5230],
        [30.9840, -17.5270],
        [30.9790, -17.5270],
        [30.9790, -17.5230]
      ]]
    });

    const parcel3Geo = JSON.stringify({
      type: "Polygon",
      coordinates: [[
        [30.9710, -17.5290],
        [30.9770, -17.5290],
        [30.9770, -17.5340],
        [30.9710, -17.5340],
        [30.9710, -17.5290]
      ]]
    });

    const parcelsRes = await client.query(`
      INSERT INTO parcels (farm_id, parcel_code, name, area_hectares, soil_type, slope, boundary_geojson, centroid_lat, centroid_lng, irrigation_type, current_status)
      VALUES 
        ($1, 'PARCEL-01', 'North Pivot Maize Field', 45.00, 'Red Sandy Clay Loam', 'Gentle (<2%)', $2::jsonb, -17.5250000, 30.9750000, 'center_pivot', 'planted'),
        ($1, 'PARCEL-02', 'Riverbank Horticulture & Tomatoes', 18.00, 'Alluvial Deep Loam', 'Flat (0-1%)', $3::jsonb, -17.5250000, 30.9815000, 'drip', 'planted'),
        ($1, 'PARCEL-03', 'Section 3 Virginia Tobacco', 30.00, 'Granite Sandveld', 'Moderate (2-4%)', $4::jsonb, -17.5315000, 30.9740000, 'overhead_sprinkler', 'planted')
      RETURNING id, parcel_code, name;
    `, [farmId, parcel1Geo, parcel2Geo, parcel3Geo]);

    const pMaizeId = parcelsRes.rows[0].id;
    const pTomatoId = parcelsRes.rows[1].id;
    const pTobaccoId = parcelsRes.rows[2].id;

    // Soil Tests for parcels
    await client.query(`
      INSERT INTO soil_tests (parcel_id, test_date, laboratory_name, ph_level, nitrogen_ppm, phosphorus_ppm, potassium_ppm, organic_matter_pct, zinc_ppm, electrical_conductivity, recommendation_notes)
      VALUES 
        ($1, '2025-09-10', 'Chemistry & Soil Research Institute (Harare)', 5.85, 38.5, 24.2, 145.0, 2.45, 1.85, 0.42, 'Soil pH is well-balanced for maize. Apply basal Compound D (7:14:7) at 400kg/ha followed by top dressing of Ammonium Nitrate (34.5% N) at 350kg/ha at 6 weeks post emergence.'),
        ($2, '2025-09-12', 'AgriLabs Zimbabwe', 6.20, 45.0, 32.0, 180.0, 3.10, 2.10, 0.55, 'Excellent organic matter and nutrient profile for indeterminate tomato production. Supplement calcium nitrate to prevent blossom end rot.'),
        ($3, '2025-09-15', 'Tobacco Research Board (Kutsaga)', 5.50, 22.0, 18.5, 110.0, 1.65, 1.40, 0.35, 'Typical light sandveld. Apply Tobacco Basal Compound C (6:15:12) with dolomitic lime at 500kg/ha to adjust soil acidity and provide magnesium.')
    `, [pMaizeId, pTomatoId, pTobaccoId]);

    // 7. Crops & Varieties
    const cropsRes = await client.query(`
      INSERT INTO crops (name, scientific_name, category, default_growth_duration_days)
      VALUES 
        ('Maize', 'Zea mays', 'cereal', 135),
        ('Virginia Tobacco', 'Nicotiana tabacum', 'cash_crop', 120),
        ('Tomato', 'Solanum lycopersicum', 'horticultural', 90),
        ('Soybeans', 'Glycine max', 'legume', 115),
        ('Wheat', 'Triticum aestivum', 'cereal', 130)
      RETURNING id, name;
    `);

    const cMaize = cropsRes.rows.find(c => c.name === 'Maize')?.id;
    const cTobacco = cropsRes.rows.find(c => c.name === 'Virginia Tobacco')?.id;
    const cTomato = cropsRes.rows.find(c => c.name === 'Tomato')?.id;

    const varietiesRes = await client.query(`
      INSERT INTO crop_varieties (crop_id, variety_name, maturity_days, drought_tolerance, disease_resistances, recommended_regions)
      VALUES 
        ($1, 'SC 719 (Mukwa)', 140, 'High', 'Grey Leaf Spot, Maize Streak Virus, Cob Rot', 'Region IIa, IIb, III'),
        ($2, 'KRK 26 (Kutsaga)', 125, 'Medium', 'Root-knot Nematodes, Wildfire, Bushy Top', 'Region IIa, IIb'),
        ($3, 'Rodade Indeterminate', 85, 'Medium', 'Fusarium Wilt, Verticillium, Nematodes', 'All agro-ecological zones')
      RETURNING id, variety_name;
    `, [cMaize, cTobacco, cTomato]);

    const vMaize = varietiesRes.rows[0].id;
    const vTobacco = varietiesRes.rows[1].id;
    const vTomato = varietiesRes.rows[2].id;

    // 8. Crop Cycles
    const cycleRes = await client.query(`
      INSERT INTO crop_cycles (parcel_id, crop_id, variety_id, season_id, planting_date, expected_harvest_date, planting_density_per_ha, target_yield_tonnes, current_stage, status, notes)
      VALUES 
        ($1, $2, $3, $4, '2025-11-20', '2026-04-10', 48000, 360.00, 'flowering_tasseling', 'growing', 'Excellent stand establishment under center pivot irrigation.'),
        ($5, $6, $7, $4, '2025-10-25', '2026-03-15', 16500, 95.00, 'ripening_curing', 'growing', 'First priming completed, high leaf quality in rocket barns.'),
        ($8, $9, $10, $4, '2025-12-05', '2026-03-10', 25000, 90.00, 'fruiting_harvest', 'harvesting', 'Ongoing weekly pickings supplied to Mbare and OK Supermarkets.')
      RETURNING id;
    `, [pMaizeId, cMaize, vMaize, currentSeasonId, pTobaccoId, cTobacco, vTobacco, pTomatoId, cTomato, vTomato]);

    const cycleMaizeId = cycleRes.rows[0].id;
    const cycleTomatoId = cycleRes.rows[2].id;

    // 9. Suppliers & Inventory Categories
    const catRes = await client.query(`
      INSERT INTO inventory_categories (name, description)
      VALUES 
        ('Fertilizers & Nutrition', 'Basal compounds, top dressing, foliar nutrients, lime'),
        ('Crop Protection & Chemicals', 'Herbicides, fungicides, insecticides, nematicides'),
        ('Certified Seeds', 'Hybrid seed certified for Zimbabwean agro-ecological zones'),
        ('Veterinary & Animal Health', 'Vaccines, dewormers, dips, antibiotics'),
        ('Livestock Feeds', 'Dairy concentrates, broiler feeds, beef finishing rations, hay bales'),
        ('Machinery Parts & Fuel', 'Diesel, hydraulic oil, filters, plow discs')
      RETURNING id, name;
    `);

    const catFert = catRes.rows[0].id;
    const catChem = catRes.rows[1].id;
    const catSeed = catRes.rows[2].id;
    const catVet = catRes.rows[3].id;

    const supRes = await client.query(`
      INSERT INTO suppliers (name, contact_person, phone, email, address, products_supplied, rating)
      VALUES 
        ('Windmill Fertilizer Zimbabwe', 'Simbarashe Zhou', '+263 242 753881', 'sales@windmill.co.zw', 'Birmingham Road, Southerton, Harare', 'Compound D, Ammonium Nitrate, Urea', 4.9),
        ('Seed Co Limited', 'Chiedza Mataranyika', '+263 242 308881', 'info@seedco.co.zw', 'Shamva Road, Stapleford, Harare', 'SC 719, SC 608, SC 529 Seed Maize, Soybeans', 5.0),
        ('Agricura Chemicals', 'Farai Dube', '+263 242 620331', 'orders@agricura.co.zw', 'Commercial Road, Workington, Harare', 'Belt, Thunder, Karate Zeon, Metolachlor', 4.8),
        ('Fivet Animal Health', 'Dr. Kudzai Mutasa', '+263 242 882000', 'veterinary@fivet.co.zw', 'Borrowdale Road, Harare', 'Bovine vaccines, Tick grease, Terramycin', 4.9)
      RETURNING id, name;
    `);

    const supWindmill = supRes.rows[0].id;
    const supSeedCo = supRes.rows[1].id;
    const supAgricura = supRes.rows[2].id;
    const supFivet = supRes.rows[3].id;

    // 10. Inventory Items
    const itemsRes = await client.query(`
      INSERT INTO inventory_items (farm_id, category_id, item_name, sku, current_quantity, unit, reorder_level, unit_cost_usd, unit_cost_zig, supplier_id, storage_location)
      VALUES 
        ($1, $2, 'Compound D Fertilizer (7:14:7) 50kg', 'FERT-CMPD-50', 140.00, 'bags', 50.00, 36.50, 1040.25, $3, 'Central Fertilizer Shed'),
        ($1, $2, 'Ammonium Nitrate (AN 34.5% N) 50kg', 'FERT-AN-50', 85.00, 'bags', 40.00, 42.00, 1197.00, $3, 'Central Fertilizer Shed'),
        ($1, $4, 'Karate Zeon 50 CS Insecticide 1L', 'CHEM-KZ-01', 18.00, 'litres', 5.00, 24.00, 684.00, $5, 'Chemical Security Locker'),
        ($1, $4, 'Thunder 145 O-TEQ Systemic 1L', 'CHEM-TH-01', 4.00, 'litres', 6.00, 38.00, 1083.00, $5, 'Chemical Security Locker'),
        ($1, $6, 'SC 719 Certified Hybrid Seed 25kg', 'SEED-SC719-25', 12.00, 'bags', 10.00, 85.00, 2422.50, $7, 'Dry Seed Store'),
        ($1, $8, 'Terramycin LA 20% Antibiotic 100ml', 'VET-TM-100', 8.00, 'bottles', 3.00, 16.50, 470.25, $9, 'Vet Clinic Fridge')
      RETURNING id, item_name;
    `, [farmId, catFert, supWindmill, catChem, supAgricura, catSeed, supSeedCo, catVet, supFivet]);

    const itemCmpdD = itemsRes.rows[0].id;
    const itemAN = itemsRes.rows[1].id;

    // 11. Farm Workers
    const workersRes = await client.query(`
      INSERT INTO workers (farm_id, full_name, national_id, phone, role_title, employment_type, daily_rate_usd, monthly_salary_usd, date_hired, emergency_contact, status)
      VALUES 
        ($1, 'Blessing Moyo', '08-456789-Z-12', '+263 71 890 1234', 'Senior Tractor & Machinery Operator', 'permanent', 15.00, 380.00, '2022-01-15', 'Tarisai Moyo (+263 77 111 2222)', 'active'),
        ($1, 'Kudzai Shumba', '63-998877-K-44', '+263 78 234 5678', 'Irrigation & Pivot Technician', 'permanent', 14.00, 350.00, '2022-03-01', 'Grace Shumba (+263 77 333 4444)', 'active'),
        ($1, 'Tawanda Sithole', '45-123789-M-19', '+263 77 987 6543', 'Livestock Herd Master', 'permanent', 16.00, 400.00, '2021-08-10', 'Martha Sithole (+263 71 555 6666)', 'active'),
        ($1, 'Evelyn Chikwanha', '63-554433-P-02', '+263 73 456 7890', 'Field Quality & Packhouse Supervisor', 'permanent', 14.00, 340.00, '2023-02-20', 'Peter Chikwanha (+263 77 777 8888)', 'active')
      RETURNING id, full_name;
    `, [farmId]);

    const wTractor = workersRes.rows[0].id;
    const wIrrigation = workersRes.rows[1].id;

    // 12. Machinery
    const machineryRes = await client.query(`
      INSERT INTO machinery (farm_id, name, equipment_type, model, serial_number, year_of_manufacture, purchase_date, purchase_price_usd, operating_hours, fuel_type, current_condition, next_service_due_hours, next_service_due_date)
      VALUES 
        ($1, 'John Deere 6120M Heavy Utility Tractor', 'tractor', '6120M 4WD Cab', '1L06120MHJJ123456', 2021, '2021-04-15', 78500.00, 1420.50, 'diesel', 'good', 1500.00, '2026-03-30'),
        ($1, 'Massey Ferguson 375 High Clearance', 'tractor', 'MF-375 75HP', 'MF375-ZW-8899', 2019, '2019-11-20', 32000.00, 2890.00, 'diesel', 'needs_service', 2900.00, '2026-02-28'),
        ($1, 'Falcon 1200L Hydraulic Boom Sprayer', 'sprayer', 'Falcon B1200', 'FLC-1200-554', 2022, '2022-09-10', 14200.00, 680.00, 'pto', 'good', 800.00, '2026-05-15'),
        ($1, 'Valley 4-Tower Center Pivot (45 Ha)', 'irrigation_pivot', 'Valley 8000 Series', 'VLY-8000-MZ45', 2020, '2020-07-01', 95000.00, 4200.00, 'electric_grid', 'good', 4500.00, '2026-06-30')
      RETURNING id, name;
    `, [farmId]);

    const mJD = machineryRes.rows[0].id;
    const mMF = machineryRes.rows[1].id;

    // Machinery Maintenance Log
    await client.query(`
      INSERT INTO machinery_maintenance (machinery_id, service_type, service_date, service_provider, cost_usd, cost_zig, operating_hours_at_service, parts_replaced, notes)
      VALUES 
        ($1, '500-Hour Comprehensive Service', '2025-10-18', 'Farmec Harare', 680.00, 19380.00, 1250.00, 'Engine oil, primary fuel filter, secondary water trap filter, air filter element, hydraulic filter', 'All fluids replaced. Engine compression and turbo boost tested within OEM spec.')
    `, [mJD]);

    // 13. Farm Tasks
    await client.query(`
      INSERT INTO farm_tasks (farm_id, parcel_id, title, description, category, assigned_to_worker_id, priority, due_date, status)
      VALUES 
        ($1, $2, 'Top Dressing Application - Ammonium Nitrate', 'Apply 150kg/ha AN top dressing along rows 1 to 45 using tractor side-dresser.', 'crop', $3, 'high', '2026-02-20', 'pending'),
        ($1, $4, 'Tomato Drip Line Flushing & Calcium Foliar Spray', 'Flush lines with acidified water to remove mineral scaling, apply CalMax foliar at 2L/ha.', 'crop', $5, 'medium', '2026-02-18', 'in_progress'),
        ($1, NULL, 'Service Massey Ferguson 375 Tractor Oil and Hydraulics', 'Scheduled 2900hr maintenance: drain engine sump, inspect front axle seals and hydraulic pump.', 'machinery', $3, 'urgent', '2026-02-19', 'pending'),
        ($1, NULL, 'Quarterly Bovine Anthrax & Blackleg Booster Vaccination', 'Administer 5ml subcutaneous Clostridial/Anthrax combo vaccine to all 65 adult breeding cows.', 'livestock', NULL, 'high', '2026-02-25', 'pending')
    `, [farmId, pMaizeId, wTractor, pTomatoId, wIrrigation]);

    // 14. Crop Activities
    await client.query(`
      INSERT INTO crop_activities (crop_cycle_id, parcel_id, activity_type, activity_date, description, quantity_applied, unit, input_item_id, machinery_id, labour_hours, cost_usd, cost_zig, performed_by_worker_id, status)
      VALUES 
        ($1, $2, 'fertilization', '2025-11-20', 'Basal application of Compound D fertilizer at planting', 18.00, 'tonnes', $3, $4, 24.0, 13140.00, 374490.00, $5, 'completed'),
        ($6, $7, 'spraying', '2026-01-14', 'Preventative copper fungicide and Karate Zeon application against early blight and bollworm', 2.50, 'litres', NULL, NULL, 6.0, 120.00, 3420.00, NULL, 'completed')
    `, [cycleMaizeId, pMaizeId, itemCmpdD, mJD, wTractor, cycleTomatoId, pTomatoId]);

    // 15. Livestock Animals (Mashona and Brahman beef & Dairy)
    const cattleRes = await client.query(`
      INSERT INTO livestock_animals (farm_id, tag_number, species, breed, birth_date, gender, current_weight_kg, acquisition_type, acquisition_date, purchase_price_usd, mother_tag, father_tag, health_status, current_pen)
      VALUES 
        ($1, 'BULL-MZ-001', 'cattle', 'Purebred Gray Brahman', '2021-09-10', 'Male', 840.00, 'purchased', '2022-04-10', 3200.00, 'COW-ZIM-40', 'BULL-TEX-09', 'healthy', 'Breeding Camp A'),
        ($1, 'COW-MZ-042', 'cattle', 'Brahman x Mashona Cross', '2022-02-14', 'Female', 510.00, 'born_on_farm', '2022-02-14', 0.00, 'COW-MZ-008', 'BULL-MZ-001', 'healthy', 'Pasture Paddock 3'),
        ($1, 'COW-MZ-078', 'dairy', 'Holstein Friesian', '2021-11-05', 'Female', 580.00, 'purchased', '2023-01-15', 1850.00, 'HOL-SA-99', 'HOL-GEN-12', 'healthy', 'Dairy Milking Shed 1'),
        ($1, 'GOAT-MZ-105', 'goat', 'Improved Boer Goat', '2023-04-12', 'Female', 48.00, 'born_on_farm', '2023-04-12', 0.00, 'GOAT-MZ-020', 'GOAT-SIRE-02', 'healthy', 'Goat Raised Slats Pen')
      RETURNING id, tag_number;
    `, [farmId]);

    const cowDairyId = cattleRes.rows[2].id;

    // Livestock Health Record
    await client.query(`
      INSERT INTO livestock_health (animal_id, event_type, event_date, medication_name, dosage, administered_by, withdrawal_period_days, withdrawal_end_date, cost_usd, notes)
      VALUES 
        ($1, 'treatment', '2026-01-20', 'Terramycin LA 20% injectable', '25ml IM', 'Dr. Kudzai Mutasa (Vet)', 14, '2026-02-03', 18.50, 'Mild foot rot infection after heavy rainfall. Complete recovery recorded.')
    `, [cowDairyId]);

    // Livestock Production Record
    await client.query(`
      INSERT INTO livestock_production (farm_id, animal_id, production_type, record_date, quantity, quality_grade, notes)
      VALUES 
        ($1, $2, 'milk_litres', '2026-02-15', 24.50, 'Grade A High Butterfat', 'Morning and evening milking combined. Tested zero antibiotic residue.')
    `, [farmId, cowDairyId]);

    // 16. Warehouses & Produce Batches
    const whRes = await client.query(`
      INSERT INTO warehouses (farm_id, name, facility_type, capacity_tonnes, current_utilization_pct, address_location, manager_name)
      VALUES 
        ($1, 'Mazowe Main Aerated Grain Silo', 'silo', 1200.00, 32.50, 'Grain Processing Hub, West Gate', 'Tendai Mutsvangwa'),
        ($1, 'Valley Climate-Controlled Cold Storage', 'cold_storage', 150.00, 68.00, 'Packhouse Complex, Glendale Road', 'Evelyn Chikwanha'),
        ($1, 'Mazowe Rocket Barn Curing Complex', 'shed', 80.00, 45.00, 'Tobacco Field Section 3', 'Farai Mandaza')
      RETURNING id, name;
    `, [farmId]);

    const whSilo = whRes.rows[0].id;
    const whCold = whRes.rows[1].id;

    // Harvest records (linked to crop cycles, parcels and storage)
    const harvestRes = await client.query(`
      INSERT INTO harvests (farm_id, crop_cycle_id, parcel_id, harvest_date, quantity_kg, measurement_unit, quality_grade, post_harvest_loss_kg, storage_warehouse_id, notes)
      VALUES 
        ($1, $2, $3, '2026-02-10', 8750.00, 'kg', 'Grade A Choice', 250.00, $4, 'Weekly picking moved to cold storage for OK Zimbabwe and Mbare dispatch.'),
        ($1, $5, $6, '2025-05-18', 342000.00, 'kg', 'GMB Grade A Export', 2000.00, $7, 'Combine harvest of previous season maize delivered to aerated silo.')
      RETURNING id;
    `, [farmId, cycleTomatoId, pTomatoId, whCold, cycleMaizeId, pMaizeId, whSilo]);
    const harvestTomatoId = harvestRes.rows[0].id;
    const harvestMaizeId = harvestRes.rows[1].id;

    // Produce Batches (traceability)
    const batchRes = await client.query(`
      INSERT INTO produce_batches (harvest_id, farm_id, batch_number, crop_name, variety_name, harvest_date, initial_quantity_kg, remaining_quantity_kg, qr_code_identifier, traceability_token, quality_grade, cert_organic)
      VALUES 
        ($2, $1, 'BATCH-2026-MZ-TOM-01', 'Tomato', 'Rodade Indeterminate', '2026-02-10', 8500.00, 3200.00, 'QR-AGRI-MZ-TOM-01', 'token_mz_tom_2026_988172', 'Grade A Choice', FALSE),
        ($3, $1, 'BATCH-2025-MZ-MZ-04', 'Maize (White Dent)', 'SC 719', '2025-05-18', 340000.00, 45000.00, 'QR-AGRI-MZ-MZ-04', 'token_mz_grain_2025_114299', 'GMB Grade A Export', FALSE)
      RETURNING id, batch_number, qr_code_identifier;
    `, [farmId, harvestTomatoId, harvestMaizeId]);

    const batchTomatoId = batchRes.rows[0].id;

    // 17. Customers & Sales
    const custRes = await client.query(`
      INSERT INTO customers (farm_id, company_name, contact_name, phone, email, physical_address, customer_type, payment_terms)
      VALUES 
        ($1, 'OK Zimbabwe Limited (Freshmark)', 'Vimbai Nhira', '+263 242 757311', 'freshmark@okzim.co.zw', '7 George Avenue, Msasa, Harare', 'retailer', '30_days_net'),
        ($1, 'Grain Marketing Board (GMB Concession Depot)', 'Depot Manager', '+263 275 2244', 'concession@gmb.co.zw', 'Silo Road, Concession, Mazowe', 'parastatal', 'immediate_transfer'),
        ($1, 'Mbare Musika Wholesale Trader Consortium', 'Baba VaTino', '+263 77 444 8888', 'mbaretraders@agrizw.org', 'Stall B44, Mbare Musika Market, Harare', 'wholesaler', 'cash_on_delivery')
      RETURNING id, company_name;
    `, [farmId]);

    const custOK = custRes.rows[0].id;
    const custGMB = custRes.rows[1].id;

    // Sales Records
    await client.query(`
      INSERT INTO sales_records (farm_id, customer_id, batch_id, invoice_number, sale_date, product_name, quantity, unit, unit_price_usd, total_amount_usd, currency_paid, exchange_rate_used, payment_status, payment_method, delivery_status)
      VALUES 
        ($1, $2, $3, 'INV-2026-0042', '2026-02-12', 'Fresh Market Rodade Tomatoes (10kg crate)', 350.00, 'crates', 7.50, 2625.00, 'USD', 1.0, 'paid', 'bank_transfer', 'delivered'),
        ($1, $4, NULL, 'INV-2025-0819', '2025-06-20', 'White Maize Grain Grade A', 295.00, 'tonnes', 335.00, 98825.00, 'USD', 1.0, 'paid', 'bank_transfer', 'delivered')
    `, [farmId, custOK, batchTomatoId, custGMB]);

    // 18. Expenses
    await client.query(`
      INSERT INTO expenses (farm_id, parcel_id, season_id, expense_date, category, description, amount_usd, amount_zig, currency_recorded, exchange_rate_applied, payment_method)
      VALUES 
        ($1, $2, $3, '2025-11-15', 'fertilizer', 'Basal Compound D Fertilizer purchase from Windmill (18 tonnes)', 13140.00, 374490.00, 'USD', 28.50, 'bank_transfer'),
        ($1, $2, $3, '2025-11-18', 'seeds', 'Seed Co SC 719 Certified Hybrid Seed (18 bags)', 1530.00, 43605.00, 'USD', 28.50, 'bank_transfer'),
        ($1, NULL, $3, '2026-01-31', 'labour', 'January 2026 Monthly Farm Staff Payroll (18 full-time & seasonal workers)', 4850.00, 138225.00, 'USD', 28.50, 'bank_transfer'),
        ($1, NULL, $3, '2026-02-05', 'fuel', 'Bulk Diesel Delivery for tractors and backup generator (2,500 Litres @ $1.52/L)', 3800.00, 108300.00, 'USD', 28.50, 'bank_transfer'),
        ($1, NULL, $3, '2026-02-10', 'electricity_zinwa', 'ZESA Power Bill for Valley Center Pivot and ZINWA Water Levy', 1420.00, 40470.00, 'USD', 28.50, 'bank_transfer')
    `, [farmId, pMaizeId, currentSeasonId]);

    // 19. Farm Budget
    await client.query(`
      INSERT INTO farm_budgets (farm_id, season_id, budget_name, planned_revenue_usd, planned_expenses_usd, contingency_amount_usd, status, budget_breakdown_json)
      VALUES (
        $1,
        $2,
        '2025/2026 Summer Season Comprehensive Operating Budget',
        245000.00,
        148000.00,
        15000.00,
        'active',
        '{
          "fertilizer": 48000,
          "chemicals": 16000,
          "seeds": 12000,
          "fuel": 22000,
          "labour": 32000,
          "machinery_maintenance": 8000,
          "irrigation_power": 10000
        }'::jsonb
      )
    `, [farmId, currentSeasonId]);

    // 20. Market Commodities & Live Market Prices (Zimbabwean Hubs)
    const commRes = await client.query(`
      INSERT INTO market_commodities (name, category, standard_unit)
      VALUES 
        ('White Maize Grain', 'cereal', 'tonne'),
        ('Flue-Cured Virginia Tobacco', 'cash_crop', 'kg'),
        ('Table Tomatoes (Fresh)', 'horticulture', 'pocket_10kg'),
        ('Soybeans', 'legume', 'tonne'),
        ('Onions', 'horticulture', 'pocket_10kg'),
        ('Irish Potatoes (BP1)', 'horticulture', 'pocket_15kg'),
        ('Brahman Beef Carcass (Super)', 'livestock', 'kg')
      ON CONFLICT (name) DO UPDATE SET standard_unit = EXCLUDED.standard_unit
      RETURNING id, name;
    `);

    const commMaize = commRes.rows.find(c => c.name === 'White Maize Grain')?.id;
    const commTobacco = commRes.rows.find(c => c.name === 'Flue-Cured Virginia Tobacco')?.id;
    const commTomato = commRes.rows.find(c => c.name === 'Table Tomatoes (Fresh)')?.id;
    const commPotato = commRes.rows.find(c => c.name === 'Irish Potatoes (BP1)')?.id;

    await client.query(`
      INSERT INTO market_prices (commodity_id, market_name, price_min_usd, price_max_usd, price_average_usd, price_average_zig, unit, recorded_date, source_verification)
      VALUES 
        ($1, 'Mbare Musika Harare', 320.00, 360.00, 340.00, 9690.00, 'tonne', CURRENT_DATE, 'Ministry of Lands & Agritex Market Watch'),
        ($1, 'Grain Marketing Board (GMB)', 335.00, 335.00, 335.00, 9547.50, 'tonne', CURRENT_DATE, 'GMB Official Gazette Floor Price'),
        ($2, 'TIMB Tobacco Auction Floors (Harare)', 2.80, 5.20, 3.85, 109.72, 'kg', CURRENT_DATE, 'Tobacco Industry and Marketing Board Daily Report'),
        ($3, 'Mbare Musika Harare', 5.50, 8.50, 7.20, 205.20, 'pocket_10kg', CURRENT_DATE, 'Mbare Produce Market Association'),
        ($3, 'Bulawayo Produce Market', 6.00, 9.50, 7.80, 222.30, 'pocket_10kg', CURRENT_DATE, 'Bulawayo Agritex Liaison'),
        ($4, 'Mbare Musika Harare', 9.00, 13.00, 11.20, 319.20, 'pocket_15kg', CURRENT_DATE, 'Mbare Produce Market Association')
    `, [commMaize, commTobacco, commTomato, commPotato]);

    // 21. Satellite NDVI Records
    await client.query(`
      INSERT INTO satellite_imagery_records (farm_id, parcel_id, capture_date, satellite_source, cloud_cover_pct, mean_ndvi, ndvi_min, ndvi_max, ndvi_status, vegetation_image_url, notes)
      VALUES 
        ($1, $2, '2026-02-10', 'Sentinel-2 MSI Level-2A', 4.20, 0.785, 0.690, 0.860, 'healthy', 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80', 'High biomass vigorously developing under center pivot. Uniform green canopy across all 45 hectares.'),
        ($1, $3, '2026-02-10', 'Sentinel-2 MSI Level-2A', 3.80, 0.810, 0.740, 0.880, 'exceptional', 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80', 'Intense canopy cover. Fruit setting observed with high photosynthetic activity.'),
        ($1, $4, '2026-02-10', 'Sentinel-2 MSI Level-2A', 4.50, 0.640, 0.520, 0.720, 'moderate_stress', 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80', 'Lower leaf senescence and yellowing as bottom leaves ripen for harvesting primings.')
    `, [farmId, pMaizeId, pTomatoId, pTobaccoId]);

    // 22. Weather Logs
    await client.query(`
      INSERT INTO weather_logs (farm_id, record_date, temp_max_c, temp_min_c, rainfall_mm, humidity_pct, wind_speed_kmh, et0_reference_evapotranspiration, solar_radiation_mj, conditions_summary)
      VALUES 
        ($1, CURRENT_DATE, 28.5, 17.2, 8.4, 74.0, 12.0, 4.8, 22.4, 'Scattered afternoon thunderstorms with moderate humidity'),
        ($1, CURRENT_DATE - INTERVAL '1 day', 29.8, 16.8, 0.0, 68.0, 14.5, 5.2, 24.1, 'Sunny with light high-altitude clouds'),
        ($1, CURRENT_DATE - INTERVAL '2 day', 27.2, 18.0, 14.2, 82.0, 16.0, 4.1, 18.6, 'Overcast with persistent morning showers')
      ON CONFLICT (farm_id, record_date) DO NOTHING;
    `, [farmId]);

    // 23. Chief Farm Manager Proactive Intelligence Report
    await client.query(`
      INSERT INTO chief_farm_manager_reports (farm_id, report_type, health_score, critical_alerts, prioritized_actions, operational_insights, financial_highlights, weather_advisory, market_intelligence)
      VALUES (
        $1,
        'daily_briefing',
        92,
        '[
          {"severity": "high", "title": "Low Stock: Thunder 145 O-TEQ", "message": "Only 4.0L remaining in chemical locker (reorder threshold: 6.0L)."},
          {"severity": "urgent", "title": "Urgent Maintenance Due: MF 375 Tractor", "message": "Operating hours have reached 2,890 hrs; 2,900 hr service deadline is in 2 days."},
          {"severity": "medium", "title": "Upcoming Bovine Booster Vaccination", "message": "Quarterly Anthrax/Blackleg immunization due on Feb 25 for 65 breeding cows."}
        ]'::jsonb,
        '[
          {"priority": 1, "task": "Dispatch operator Blessing Moyo for 150kg/ha AN top-dressing on North Pivot Maize."},
          {"priority": 2, "task": "Book Farmec mobile mechanic for Massey Ferguson 375 scheduled engine and hydraulic service."},
          {"priority": 3, "task": "Place purchase order with Agricura for 20L Thunder 145 O-TEQ to prevent spray gap."}
        ]'::jsonb,
        '[
          {"category": "Crops", "detail": "North Pivot Maize NDVI is 0.785 (healthy), projected yield 8.0 tonnes/ha."},
          {"category": "Livestock", "detail": "Daily herd milk production reached 24.5L with zero mastitis cases."},
          {"category": "Storage", "detail": "Valley Cold Storage is at 68% utilization with 3.2 tonnes of packed Rodade tomatoes."}
        ]'::jsonb,
        '{
          "monthly_revenue_usd": 101450.00,
          "monthly_expenses_usd": 24740.00,
          "net_cash_flow_usd": 76710.00,
          "budget_adherence_pct": 94.2
        }'::jsonb,
        '{
          "forecast": "Afternoon convective showers anticipated over Mazowe Valley with 8-15mm rain expected.",
          "irrigation_action": "Pause Center Pivot irrigation for 24 hours to conserve electrical pumping units and prevent root waterlogging."
        }'::jsonb,
        '{
          "tomato_spot_trend": "Mbare Musika prices increased by +12% week-on-week to $7.20/crate due to reduced supply from Mutoko.",
          "recommendation": "Accelerate sorting and dispatch of 150 crates from Valley Cold Storage to capture current peak prices."
        }'::jsonb
      )
    `, [farmId]);

    // 24. AI Crop Disease Scans (Realistic historical scans)
    await client.query(`
      INSERT INTO disease_scans (farm_id, parcel_id, crop_name, image_url, ai_detected_disease, confidence_percentage, symptoms, possible_causes, chemical_treatment, organic_treatment, prevention_protocol, status)
      VALUES 
        ($1, $2, 'Maize', 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80', 'Grey Leaf Spot (Cercospora zeae-maydis)', 94.50, 'Rectangular tan-to-grey necrotic lesions delimited by leaf veins on lower and middle leaves.', 'High relative humidity (>90%), warm temperatures (25-30C), zero-tillage residue retention from previous cereal crop.', 'Apply Azoxystrobin + Difenoconazole (Amistar Top) at 500ml/ha or Pyraclostrobin (Opera) at early tassel emergence.', 'Foliar application of Bacillus subtilis biological spray, bio-stimulants with soluble silica to reinforce plant epidermal cell walls.', 'Plant resistant cultivars (SC 719 has proven tolerance), practice 2-year crop rotation with non-host legumes (Soybeans), shred crop residue.', 'resolved'),
        ($1, $3, 'Tomato', 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80', 'Early Blight (Alternaria solani)', 91.80, 'Concentric ring target-board lesions with surrounding chlorotic halo on older basal leaves.', 'Alternating wet and dry cycles, splash dispersal from overhead sprinkler or heavy rain droplets hitting bare soil.', 'Foliar spray with Chlorothalonil 720 SC (2L/ha) or Mancozeb 800 WP (2.5kg/ha) alternated with systemic Difenoconazole.', 'Neem oil 0.5% emulsion, copper oxychloride at preventative rate, prune lower diseased leaves 15cm above soil bed.', 'Mulch soil surface with clean grass or plastic mulch to stop rain splash, ensure drip irrigation avoids foliage wetting, widen row spacing.', 'suspected')
    `, [farmId, pMaizeId, pTomatoId]);

    // 25. Agricultural Learning Resources
    await client.query(`
      INSERT INTO learning_resources (title, category, media_type, author_name, content_markdown, tags, is_offline_available)
      VALUES 
        (
          'Agritex Maize Production Handbook for Natural Region II',
          'crop_production',
          'article',
          'Agritex National Directorate of Agronomy',
          '# Commercial Maize Production in Zimbabwe (Region II)\n\n### 1. Land Preparation and Soil Testing\nEarly winter ploughing to depths of 25-30cm ensures conservation of subsoil moisture and accelerates decomposition of previous crop residues.\n\n### 2. Fertilizer Regimes\n- **Basal:** Apply Compound D (7:14:7) at 400kg/ha band placed 5cm away from the seed.\n- **Top Dressing:** Ammonium Nitrate (34.5% N) split into two 175kg/ha applications at 4 weeks and 7 weeks after emergence.\n\n### 3. Weed and Pest Management\nControl Fall Armyworm (Spodoptera frugiperda) using Ampligo 150 ZC or Belt 480 SC at the first sighting of window-pane leaf damage.',
          'maize, agritex, fertilizer, pest_management, region_ii',
          TRUE
        ),
        (
          'Tobacco Curing & Rocket Barn Energy Optimization Guide',
          'zimbabwe_farming_handbook',
          'article',
          'Tobacco Research Board (TRB Kutsaga)',
          '# Modern Rocket Barn Operations\n\nRocket barns reduce firewood consumption by up to 60% compared to traditional curing barns.\n\n### Key Stages:\n1. **Yellowing Phase:** Maintain temperature at 35°C to 38°C with dry bulb and wet bulb depression of 1-2°C.\n2. **Colour Fixing:** Gradually increase furnace heat by 0.5°C per hour until reaching 43°C.\n3. **Leaf Drying:** 49°C to 54°C with full ventilation.\n4. **Stem Drying:** 70°C until the midrib snaps cleanly.',
          'tobacco, curing, rocket_barn, kutsaga, energy_efficiency',
          TRUE
        ),
        (
          'Tick-borne Disease Prevention & Dipping Calendars in Zimbabwe',
          'livestock_management',
          'article',
          'Department of Veterinary Services (DVS)',
          '# The 5-5-4 Dipping Regimen\n\nDuring high summer tick challenge periods, farmers must adhere to the national dipping calendar:\n- Dip every 5 days during peak rainy months (December to March).\n- Target the four major tick-borne killers: Theileriosis (January Disease), Babesiosis (Redwater), Anaplasmosis (Gallsickness), and Heartwater.\n- Apply tick grease to ear canals, under tail, and scrotum/udder.',
          'livestock, veterinary, dipping, tick_borne, cattle, dvs',
          TRUE
        )
      ON CONFLICT DO NOTHING;
    `);

    // 26. Community Forum Post
    await client.query(`
      INSERT INTO community_posts (author_id, title, category, content, tags, likes_count, comments_count)
      VALUES (
        $1,
        'Experience with SC 719 vs Pioneer 30G19 under Center Pivot in Mazowe',
        'Crop Production',
        'Good day fellow Zimbabwean farmers! We just completed tasseling on 45ha of SC 719 Mukwa under pivot irrigation. Stand count was 48,000 plants/ha with basal Compound D at 400kg. Uniformity is outstanding with virtually zero grey leaf spot. Who has experience comparing this to P30G19 on red clay soils?',
        'maize, sc719, center_pivot, mazowe, varieties',
        8,
        3
      )
    `, [ownerId]);

    // 27. System Notifications
    await client.query(`
      INSERT INTO system_notifications (user_id, farm_id, title, message, notification_type, is_read, link_url)
      VALUES 
        ($1, $2, 'Chief Farm Manager: Daily Briefing Ready', 'Health score 92/100. 1 low stock item and 1 tractor maintenance alert require attention.', 'chief_manager', FALSE, '/chief-manager'),
        ($1, $2, 'Low Stock Warning: Thunder 145 O-TEQ', 'Current stock is 4.0L, which is below the 6.0L safety threshold.', 'low_stock', FALSE, '/inventory'),
        ($1, $2, 'Satellite Vegetation Health Update', 'New Sentinel-2 NDVI imagery processed for North Pivot Maize: 0.785 (Healthy).', 'satellite_alert', FALSE, '/gis-mapping')
    `, [ownerId, farmId]);

    await client.query('COMMIT');
    console.log('✅ AgriSense AI database seeded successfully with comprehensive agricultural records!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err);
    throw err;
  } finally {
    client.release();
  }
};

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
