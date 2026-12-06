-- Additive: per-image zoom on the brand-stage / contain plate (40–200%, default 100).
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "stageScale" DOUBLE PRECISION NOT NULL DEFAULT 100;
