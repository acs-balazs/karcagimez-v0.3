ALTER TABLE "ProductImage" ADD COLUMN "isShowcase" BOOLEAN NOT NULL DEFAULT false;

UPDATE "ProductImage"
SET "isHero" = false;
