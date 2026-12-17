-- AlterEnum
ALTER TYPE "ItemKind" ADD VALUE 'COMBO';

-- AlterTable
ALTER TABLE "Flavor" ADD COLUMN     "toppings" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "comboId" TEXT,
ADD COLUMN     "includes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "Combo" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "imageUrl" VARCHAR(300),
    "sizeId" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "days" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Combo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComboGroup" (
    "comboId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,

    CONSTRAINT "ComboGroup_pkey" PRIMARY KEY ("comboId","groupId")
);

-- CreateTable
CREATE TABLE "ComboProduct" (
    "comboId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "ComboProduct_pkey" PRIMARY KEY ("comboId","productId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Combo_slug_key" ON "Combo"("slug");

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "Combo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Combo" ADD CONSTRAINT "Combo_sizeId_fkey" FOREIGN KEY ("sizeId") REFERENCES "PizzaSize"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboGroup" ADD CONSTRAINT "ComboGroup_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "Combo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboGroup" ADD CONSTRAINT "ComboGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "FlavorGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboProduct" ADD CONSTRAINT "ComboProduct_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "Combo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComboProduct" ADD CONSTRAINT "ComboProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- integridade
ALTER TABLE "Combo" ADD CONSTRAINT "Combo_values_check" CHECK ("priceCents" >= 0 AND "days" <@ ARRAY[0,1,2,3,4,5,6]);
ALTER TABLE "ComboProduct" ADD CONSTRAINT "ComboProduct_quantity_check" CHECK ("quantity" BETWEEN 1 AND 20);
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_kind_check";
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_kind_check" CHECK (
  ("kind" = 'PRODUCT' AND "productId" IS NOT NULL)
  OR ("kind" IN ('PIZZA', 'COMBO') AND "productId" IS NULL AND "sizeName" IS NOT NULL AND "doughName" IS NOT NULL)
);
