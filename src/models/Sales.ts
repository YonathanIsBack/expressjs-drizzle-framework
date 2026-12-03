import { sql } from 'drizzle-orm';
import { date, int, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { Customer } from './Customer';

export const Sales = mysqlTable('sales_tbl', {
  id: int('id').primaryKey().autoincrement(),
  customerId: int('customer_id').references(() => Customer.id),
  transactionCode: varchar('transaction_code', { length: 25 }).notNull(),
  orderDate: date('order_date').notNull(),
  paymentDate: date('payment_date'),
  deliveryDate: date('delivery_date'),
  customerName: varchar('customer_name', { length: 150 }).notNull(),
  address: text('address'),
  status: varchar('status', { length: 50 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
