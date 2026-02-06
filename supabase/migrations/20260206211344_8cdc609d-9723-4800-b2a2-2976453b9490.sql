
-- Add first_name, last_name, and phone_number columns
ALTER TABLE public.contact_submissions 
  ADD COLUMN first_name text,
  ADD COLUMN last_name text,
  ADD COLUMN phone_number text;

-- Migrate existing data: split name into first_name/last_name
UPDATE public.contact_submissions 
SET 
  first_name = split_part(name, ' ', 1),
  last_name = CASE 
    WHEN position(' ' in name) > 0 THEN substring(name from position(' ' in name) + 1)
    ELSE ''
  END;

-- Make new columns NOT NULL after migration
ALTER TABLE public.contact_submissions 
  ALTER COLUMN first_name SET NOT NULL,
  ALTER COLUMN last_name SET NOT NULL,
  ALTER COLUMN phone_number SET NOT NULL,
  ALTER COLUMN first_name SET DEFAULT '',
  ALTER COLUMN last_name SET DEFAULT '',
  ALTER COLUMN phone_number SET DEFAULT '';

-- Drop the old name column
ALTER TABLE public.contact_submissions DROP COLUMN name;
