import { sql } from 'drizzle-orm';
import { int, mysqlTable, timestamp, tinyint, varchar } from 'drizzle-orm/mysql-core';
import { Item } from './Item';

export const ItemImage = mysqlTable('item_image_tbl', {
  id: int('id').primaryKey().autoincrement(),
  itemId: int('item_id').notNull().references(() => Item.id),
  filename: varchar('filename', { length: 255 }).notNull(),
  originalFilename: varchar('original_filename', { length: 255 }).notNull(),
  mimeType: varchar('mime_type', { length: 50 }).notNull(),
  imageSize: int('image_size'),
  path: varchar('path', { length: 255 }),
  isThumbnail: tinyint('is_thumbnail').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
