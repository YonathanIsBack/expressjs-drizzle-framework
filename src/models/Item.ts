import { sql } from 'drizzle-orm';
import { int, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { Category } from './Category';

export const Item = mysqlTable('item_tbl', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  categoryId: int('category_id').references(() => Category.id),
  quantityOnHand: int('quantity_on_hand').notNull().default(0),
  quantityOnHold: int('quantity_on_hold').notNull().default(0),
  quantitySellable: int('quantity_sellable').notNull().default(0),
  description: text(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
