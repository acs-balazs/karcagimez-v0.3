CREATE TABLE IF NOT EXISTS "StoryAlbumImage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "yearId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "caption" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StoryAlbumImage_yearId_fkey" FOREIGN KEY ("yearId") REFERENCES "StoryYear" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "StoryAlbumImage_yearId_orderIndex_idx" ON "StoryAlbumImage"("yearId", "orderIndex");
