-- Migration 006: Add 360° panorama viewer configuration columns to services table

ALTER TABLE services
    ADD COLUMN IF NOT EXISTS enable_360 BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS panorama_360_src TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS panorama_360_before_src TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS panorama_360_placement VARCHAR(50) DEFAULT 'tab';
