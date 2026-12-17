-- AlterTable
ALTER TABLE "Flavor" ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- os sabores que já tinham foto continuam em destaque
UPDATE "Flavor" SET "isFeatured" = true WHERE "imageUrl" IS NOT NULL;
