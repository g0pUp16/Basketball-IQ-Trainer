-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mode" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "questions" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "rankLabel" TEXT NOT NULL
);
