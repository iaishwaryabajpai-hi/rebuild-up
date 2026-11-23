-- ============================================================================
-- Migration: 0001_profiles.sql
-- Description: Creates the unified user profile table in Cloudflare D1
-- Links Supabase Auth (Email & Phone OTP identities) to Rebuild Up profiles
-- ============================================================================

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
