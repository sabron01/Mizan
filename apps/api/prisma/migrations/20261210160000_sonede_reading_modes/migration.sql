-- Lot 02: unknown billed quantities are represented by NULL, never by a fabricated zero.
ALTER TABLE "invoice_lines"
  ALTER COLUMN "quantity" DROP NOT NULL;
