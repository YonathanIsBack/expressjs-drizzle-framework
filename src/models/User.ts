import { sql } from 'drizzle-orm';
import { int, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';

export const User = mysqlTable('user_tbl', {
  id: int('id').primaryKey().autoincrement(),
  displayName: varchar('display_name', { length: 250 }).notNull(),
  username: varchar('username', { length: 50 }).notNull(),
  email: varchar('email', { length: 250 }),
  password: text('password').notNull(),
  isActive: int('isactive').notNull().default(1),
  lastLogin: timestamp('last_login'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
