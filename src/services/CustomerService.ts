import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { Customer, buildCustomer } from '../models/Customer';
import { BaseService, PaginationOptions } from './BaseService';

export class CustomerService extends BaseService {
  constructor() {
    super(Customer);
  }

  async getAll(options: PaginationOptions = {}) {
    const { data, pagination } = await this.findAllPaginated<any>(options);

    return { data: data.map(buildCustomer), pagination };
  }

  protected override buildSearchWhereClause(searchParam?: string): SQL | undefined {
    if (!searchParam || searchParam.trim() === '') {
      return undefined;
    }

    const searchTerm = `%${searchParam}%`;

    return sql`${Customer.firstName} LIKE ${searchTerm} OR 
               ${Customer.middleName} LIKE ${searchTerm} OR 
               ${Customer.lastName} LIKE ${searchTerm} OR 
               ${Customer.phoneNumber} LIKE ${searchTerm} OR 
               ${Customer.email} LIKE ${searchTerm}`;
  }

  async getOne(filter: { id?: number }): Promise<any | undefined> {
    const { id } = filter;
    const conditions: any[] = [];

    if (id !== undefined) {
      conditions.push(sql`${Customer.id} = ${id}`);
    }

    const [result] = await db
      .select()
      .from(Customer)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    return result ? buildCustomer(result) : null;
  }

  async create(
    data: {
      firstName: string;
      middleName?: string;
      lastName?: string;
      phoneNumber?: string;
      email?: string;
      fullTextAddress?: string;
      cityId?: number;
      districtId?: number;
      subDistrictId?: number;
    },
    transaction?: any
  ): Promise<any> {
    return buildCustomer(await this.save(data, transaction));
  }

  async update(
    id: number,
    data: {
      firstName?: string;
      middleName?: string;
      lastName?: string;
      phoneNumber?: string;
      email?: string;
      fullTextAddress?: string;
      cityId?: number;
      districtId?: number;
      subDistrictId?: number;
    },
    rowversion: number,
    transaction?: any
  ): Promise<any> {
    return buildCustomer(await super.update(id, data, rowversion, 'update', transaction));
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      firstName: 'First Name',
      middleName: 'Middle Name',
      lastName: 'Last Name',
      phoneNumber: 'Phone Number',
      email: 'Email',
      fullTextAddress: 'Full Text Address',
      cityId: 'City',
      districtId: 'District',
      subDistrictId: 'Sub District',
    };

    return columnMapping[columnName] || columnName;
  }
}
