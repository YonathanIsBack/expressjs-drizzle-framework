import { sql } from 'drizzle-orm';
import { int, mysqlTable, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { City } from './City';
import { District } from './District';

export const SubDistrict = mysqlTable('sub_district_tbl', {
  id: int('id').primaryKey().autoincrement(),
  cityId: int('city_id').notNull().references(() => City.id),
  districtId: int('district_id').notNull().references(() => District.id),
  postCode: varchar('post_code', { length: 10 }),
  name: varchar('name', { length: 100 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});
