-- RedefineTables
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "desc" TEXT,
    "price1kg" INTEGER NOT NULL,
    "price500g" INTEGER NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "themeColor" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Products" ("createdAt", "desc", "id", "name", "price1kg", "price500g", "slug", "updatedAt") SELECT "createdAt", "desc", "id", "name", "price1kg", "price500g", "slug", "updatedAt" FROM "Products";
DROP TABLE "Products";
ALTER TABLE "new_Products" RENAME TO "Products";
CREATE UNIQUE INDEX "Products_slug_key" ON "Products"("slug");
PRAGMA foreign_key_check;
PRAGMA foreign_keys=ON;

-- CreateIndex
CREATE INDEX "ProductImage_url_idx" ON "ProductImage"("url");

-- CreateIndex
CREATE INDEX "StoryAlbumImage_url_idx" ON "StoryAlbumImage"("url");

-- CreateIndex
CREATE INDEX "StoryImage_url_idx" ON "StoryImage"("url");
