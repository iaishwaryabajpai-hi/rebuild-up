-- ============================================================================
-- Rebuild Up — Cloudflare D1 Database Schema
-- Architecture: Edge-first food logging with immutable meal snapshotting
-- ============================================================================

-- Unified user profiles (Supabase Auth Email + Mobile OTP integration)
CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    phone TEXT UNIQUE,
    full_name TEXT,
    date_of_birth TEXT,
    gender TEXT,
    role TEXT DEFAULT 'PATIENT',
    diet_type TEXT DEFAULT 'PCOS_INSULIN_RESISTANT',
    onboarding_stage TEXT DEFAULT 'COMPLETED',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON profiles(phone);

-- Users and their individualized nutritional targets
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    age INTEGER,
    sex TEXT,
    height REAL,
    weight REAL,
    goal TEXT,
    daily_calorie_target INTEGER NOT NULL DEFAULT 2000,
    protein_target REAL NOT NULL DEFAULT 120,
    carb_target REAL NOT NULL DEFAULT 220,
    fat_target REAL NOT NULL DEFAULT 70,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Foods catalog (cached from Open Food Facts, vision classifier, or internal IFCT)
CREATE TABLE IF NOT EXISTS foods (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    brand TEXT,
    barcode TEXT UNIQUE,
    source TEXT NOT NULL DEFAULT 'CUSTOM', -- 'OPEN_FOOD_FACTS', 'CUSTOM', 'VISION', 'IFCT'
    source_id TEXT,
    image_url TEXT,
    serving_size REAL DEFAULT 100,
    calories REAL NOT NULL DEFAULT 0,
    protein REAL NOT NULL DEFAULT 0,
    carbs REAL NOT NULL DEFAULT 0,
    fat REAL NOT NULL DEFAULT 0,
    micronutrients_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Meals container (daily meal sessions: BREAKFAST, LUNCH, DINNER, SNACK)
CREATE TABLE IF NOT EXISTS meals (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    meal_type TEXT NOT NULL, -- 'BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'
    meal_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_calories REAL NOT NULL DEFAULT 0,
    total_protein REAL NOT NULL DEFAULT 0,
    total_carbs REAL NOT NULL DEFAULT 0,
    total_fat REAL NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Meal items: CRITICAL DESIGN DECISION:
-- Stores the FROZEN snapshot of nutrition actually calculated for this meal item.
-- Never relies on joining dynamic food definitions for historical calculations.
CREATE TABLE IF NOT EXISTS meal_items (
    id TEXT PRIMARY KEY,
    meal_id TEXT NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
    food_id TEXT REFERENCES foods(id),
    quantity REAL NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'portion',
    calories REAL NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    image_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indices for rapid edge queries
CREATE INDEX IF NOT EXISTS idx_meals_user_time ON meals(user_id, meal_time);
CREATE INDEX IF NOT EXISTS idx_meal_items_meal ON meal_items(meal_id);
CREATE INDEX IF NOT EXISTS idx_foods_barcode ON foods(barcode);
CREATE INDEX IF NOT EXISTS idx_foods_name ON foods(name);

-- Initial Common Foods Cache (standard staples + Indian foods)
INSERT OR IGNORE INTO foods (id, name, brand, barcode, source, serving_size, calories, protein, carbs, fat)
VALUES 
  ('food_egg', 'Whole Egg (Large)', 'Generic', 'EGG-001', 'CUSTOM', 50, 70, 6.3, 0.4, 4.8),
  ('food_toast', 'Whole Wheat Toast', 'Generic', 'TOAST-001', 'CUSTOM', 35, 80, 4.0, 15.0, 1.0),
  ('food_milk', 'Toned Cow Milk (1 Glass)', 'Generic', 'MILK-001', 'CUSTOM', 200, 120, 6.2, 9.6, 6.4),
  ('food_chicken_breast', 'Grilled Chicken Breast', 'Generic', 'CHICKEN-001', 'CUSTOM', 100, 165, 31.0, 0.0, 3.6),
  ('food_rice', 'Steamed Basmati Rice', 'Generic', 'RICE-001', 'CUSTOM', 150, 195, 4.2, 43.0, 0.5),
  ('food_salad', 'Garden Salad with Dressing', 'Generic', 'SALAD-001', 'CUSTOM', 120, 110, 2.0, 8.0, 7.0),
  ('food_roti', 'Wheat Roti / Chapati', 'Generic', 'ROTI-001', 'IFCT', 40, 105, 3.1, 20.0, 0.8),
  ('food_biryani', 'Chicken Biryani', 'Generic', 'BIRYANI-001', 'IFCT', 100, 180, 8.0, 22.0, 6.5),
  ('food_dal', 'Yellow Moong Dal Tadka', 'Generic', 'DAL-001', 'IFCT', 150, 145, 8.5, 19.0, 3.5),
  ('food_paneer', 'Paneer Tikka', 'Generic', 'PANEER-001', 'IFCT', 100, 260, 18.0, 6.0, 19.0);
