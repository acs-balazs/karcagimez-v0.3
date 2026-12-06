PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "desc" TEXT,
    "image" TEXT,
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
    "image",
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
    "image",
    "price1kg",
    "price500g",
    "createdAt",
    "updatedAt"
FROM "Products";

DROP TABLE "Products";
ALTER TABLE "new_Products" RENAME TO "Products";

CREATE UNIQUE INDEX "Products_slug_key" ON "Products"("slug");

PRAGMA foreign_keys=ON;
