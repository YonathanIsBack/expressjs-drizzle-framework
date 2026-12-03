import { sql } from 'drizzle-orm';
import { int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';

export const PaymentChannel = mysqlTable('payment_channel_tbl', {
  id: int('id').primaryKey().autoincrement(),
  channelName: varchar('channel_name', { length: 50 }).notNull(),
  accountNumber: varchar('account_number', { length: 25 }).notNull(),
  accountHolderName: varchar('account_holder_name', { length: 150 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
