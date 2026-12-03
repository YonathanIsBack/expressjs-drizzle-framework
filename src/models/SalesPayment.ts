import { sql } from 'drizzle-orm';
import { date, int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { Sales } from './Sales';

export const SalesPayment = mysqlTable('sales_payment_tbl', {
  id: int('id').primaryKey().autoincrement(),
  salesId: int('sales_id').notNull().references(() => Sales.id),
  referenceNo: varchar('reference_no', { length: 250 }).notNull(),
  paymentDate: date('payment_date'),
  paymentChannel: varchar('payment_channel', { length: 50 }),
  accountNumber: varchar('account_number', { length: 25 }),
  accountHolderName: varchar('account_holder_name', { length: 150 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
