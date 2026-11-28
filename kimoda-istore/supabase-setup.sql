-- ================================================================
-- KIMODA iSTORE — Supabase Setup
-- Run this ENTIRE file in Supabase SQL Editor (project: Kimodaistore)
-- ================================================================

-- 1. Products table
CREATE TABLE IF NOT EXISTS public.products (
  id           UUID         DEFAULT gen_random_uuid() PRIMARY KEY,
  name         TEXT         NOT NULL,
  description  TEXT         NOT NULL DEFAULT '',
  price        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  category     TEXT         NOT NULL DEFAULT 'cover'
                            CHECK (category IN ('phone', 'cover', 'lens')),
  color        TEXT         NOT NULL DEFAULT '',
  image_path   TEXT         NOT NULL DEFAULT '',
  is_available BOOLEAN      NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- 2. Auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS products_updated_at ON public.products;
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- 3. Row Level Security
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Public can read all products
CREATE POLICY "public_read_products"
  ON public.products FOR SELECT
  TO public USING (true);

-- Authenticated users (admin) can insert
CREATE POLICY "auth_insert_products"
  ON public.products FOR INSERT
  TO authenticated WITH CHECK (true);

-- Authenticated users (admin) can update
CREATE POLICY "auth_update_products"
  ON public.products FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

-- Authenticated users (admin) can delete
CREATE POLICY "auth_delete_products"
  ON public.products FOR DELETE
  TO authenticated USING (true);

-- 4. Make the Phone-images bucket public (bucket already created)
UPDATE storage.buckets
SET public = true
WHERE id = 'Phone-images';

-- 5. Storage policies for Phone-images
DROP POLICY IF EXISTS "public_read_images"  ON storage.objects;
DROP POLICY IF EXISTS "auth_insert_images"  ON storage.objects;
DROP POLICY IF EXISTS "auth_update_images"  ON storage.objects;
DROP POLICY IF EXISTS "auth_delete_images"  ON storage.objects;

CREATE POLICY "public_read_images"
  ON storage.objects FOR SELECT
  TO public USING (bucket_id = 'Phone-images');

CREATE POLICY "auth_insert_images"
  ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'Phone-images');

CREATE POLICY "auth_update_images"
  ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'Phone-images');

CREATE POLICY "auth_delete_images"
  ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'Phone-images');

-- Done. Your Kimoda iStore database is ready.
