import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { City } from '../models/City';
import { BaseService, PaginationOptions } from './BaseService';

export class CityService extends BaseService {
  constructor() {
    super(City);
  }

  async getAll(options: PaginationOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  protected override buildSearchWhereClause(searchParam?: string): SQL | undefined {
    if (!searchParam || searchParam.trim() === '') {
      return undefined;
    }

    const searchTerm = `%${searchParam}%`;

    return sql`${City.name} LIKE ${searchTerm}`;
  }

  async getOne(filter: { id?: number; name?: string }): Promise<any | undefined> {
    const { id, name } = filter;
    const conditions: any[] = [];

    if (id !== undefined) {
      conditions.push(sql`${City.id} = ${id}`);
    }
    if (name !== undefined) {
      conditions.push(sql`${City.name} = ${name}`);
    }

    const [result] = await db
      .select()
      .from(City)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    return result || null;
  }

  async create(data: { name: string }, transaction?: any) {
    return await this.save(data, transaction);
  }

  async update(id: number, data: { name?: string }, rowversion: number, transaction?: any) {
    return await super.update(id, data, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      name: 'Name',
    };

    return columnMapping[columnName] || columnName;
  }
}
