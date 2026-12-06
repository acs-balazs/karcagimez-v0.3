PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "desc" TEXT,
    "price1kg" INTEGER NOT NULL,
    "price500g" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

INSERT INTO "new_Products" (
    "id",
    "name",
    "slug",
    "desc",
    "price1kg",
    "price500g",
    "createdAt",
    "updatedAt"
)
SELECT
    "id",
    "name",
    "slug",
    "desc",
    "price1kg",
    "price500g",
    "createdAt",
    "updatedAt"
FROM "Products";

CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "isHero" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "ProductImage" (
    "id",
    "productId",
    "url",
    "alt",
    "orderIndex",
    "isHero",
    "createdAt",
    "updatedAt"
)
SELECT
    lower(hex(randomblob(16))),
    "id",
    "image",
    "name",
    0,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Products"
WHERE "image" IS NOT NULL AND trim("image") <> '';

DROP TABLE "Products";
ALTER TABLE "new_Products" RENAME TO "Products";

CREATE UNIQUE INDEX "Products_slug_key" ON "Products"("slug");
CREATE INDEX "ProductImage_productId_orderIndex_idx" ON "ProductImage"("productId", "orderIndex");

PRAGMA foreign_keys=ON;
