import { sql } from 'drizzle-orm';
import { int, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { City } from './City';
import { District } from './District';
import { SubDistrict } from './SubDistrict';

export const Customer = mysqlTable('customer_tbl', {
  id: int('id').primaryKey().autoincrement(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  middleName: varchar('middle_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  phoneNumber: varchar('phone_number', { length: 25 }),
  email: varchar('email', { length: 255 }),
  fullTextAddress: text('full_text_address'),
  cityId: int('city_id').references(() => City.id),
  districtId: int('district_id').references(() => District.id),
  subDistrictId: int('sub_district_id').references(() => SubDistrict.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' })
    .notNull()
    .default(sql`now()`),
  rowversion: int('rowversion').notNull().default(1),
});

export type CustomerRecord = typeof Customer.$inferSelect;

export type CustomerEntity = CustomerRecord & { fullName: string };

export const buildCustomer = (customer: any): CustomerEntity => ({
  ...customer,
  fullName: [customer.firstName, customer.middleName, customer.lastName]
    .filter((part) => part != null && part.trim() !== '')
    .join(' '),
});
