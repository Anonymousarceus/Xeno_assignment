-- Initialize the database for Xeno platform
-- This file will be executed when the PostgreSQL container starts

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Set timezone
SET timezone = 'UTC';

-- Create indexes for better performance (these will be created by Prisma migrations, but good to have)
-- Additional indexes can be added here as needed

-- Insert initial configuration data if needed
-- This is just a placeholder - actual seeding should be done via Prisma seed script