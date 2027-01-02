-- Add post-signup onboarding progress and acquisition attribution fields.
ALTER TABLE "users" ADD COLUMN "onboardingCompletedAt" DATETIME;
ALTER TABLE "users" ADD COLUMN "onboardingStep" TEXT;
ALTER TABLE "users" ADD COLUMN "onboardingGoal" TEXT;
ALTER TABLE "users" ADD COLUMN "acquisitionSource" TEXT;
ALTER TABLE "users" ADD COLUMN "acquisitionDetail" TEXT;

-- Mark all existing users as having completed setup onboarding so they are never redirected.
UPDATE "users"
SET "onboardingCompletedAt" = COALESCE("updatedAt", "createdAt")
WHERE "onboardingCompletedAt" IS NULL;
