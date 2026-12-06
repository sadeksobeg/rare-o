-- Additive: trader-stated brokerage price currency (USD | SYP).
ALTER TABLE "BrokerageRequest"
  ADD COLUMN IF NOT EXISTS "statedPriceCurrency" TEXT NOT NULL DEFAULT 'USD';
