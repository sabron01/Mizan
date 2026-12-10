-- Lot 02: an unknown billed quantity must remain NULL, not be stored as zero.
ALTER TABLE "invoice_lines"
  ALTER COLUMN "quantity" DROP NOT NULL;
