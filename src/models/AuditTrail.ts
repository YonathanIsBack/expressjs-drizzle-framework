import { sql } from 'drizzle-orm';
import { int, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';

export const AuditTrail = mysqlTable('audit_trail_tbl', {
  id: int('id').primaryKey().autoincrement(),
  modelName: varchar('model', { length: 50 }).notNull(),
  serviceName: varchar('service_name', { length: 150 }).notNull(),
  packageName: varchar('package_name', { length: 250 }).notNull(),
  recordId: int('record_id'),
  action: varchar('action', { length: 50 }),
  oldRecord: text('old_record'),
  newRecord: text('new_record'),
  userId: int('user_id'),
  username: varchar('username', { length: 250 }),
  sourceUrl: varchar('source_url', { length: 255 }),
  sourceMenuUrl: varchar('source_menu_url', { length: 255 }),
  sourceId: int('source_id'),
  sourcePackageName: varchar('source_package_name', { length: 250 }),
  sourceServiceName: varchar('source_service_name', { length: 150 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});