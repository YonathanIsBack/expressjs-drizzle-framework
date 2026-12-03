import { sql } from 'drizzle-orm';
import { decimal, int, mysqlTable, timestamp } from 'drizzle-orm/mysql-core';
import { Item } from './Item';
import { Sales } from './Sales';

export const SalesItem = mysqlTable('sales_item_tbl', {
  id: int('id').primaryKey().autoincrement(),
  salesId: int('sales_id').notNull().references(() => Sales.id),
  itemId: int('item_id').notNull().references(() => Item.id),
  price: decimal('price', { precision: 22, scale: 6 }).notNull(),
  quantity: int('quantity').notNull(),
  discount: decimal('discount', { precision: 22, scale: 6 }).notNull(),
  totalPrice: decimal('total_price', { precision: 22, scale: 6 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
