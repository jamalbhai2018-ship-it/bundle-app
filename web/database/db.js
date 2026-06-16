import pkg from "@prisma/client";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export async function initDB() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS bundles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop TEXT NOT NULL,
      name TEXT NOT NULL,
      status TEXT DEFAULT 'Draft',
      bundle_type TEXT DEFAULT 'Free gift',
      main_product_id TEXT,
      main_product_title TEXT,
      main_product_price REAL,
      main_product_original_price REAL,
      main_product_image TEXT,
      show_free_shipping INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
}

export default prisma;