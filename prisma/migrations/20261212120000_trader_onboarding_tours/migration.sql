-- Additive only: which portal guided tours a trader has finished or skipped,
-- so a tour shows once per trader across devices. Shape: { "<tourId>": { "v": 1, "s": "done"|"skipped", "at": "<iso>" } }
ALTER TABLE "TraderAccount" ADD COLUMN "onboardingTours" JSONB NOT NULL DEFAULT '{}';
