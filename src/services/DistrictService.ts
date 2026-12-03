import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { City } from '../models/City';
import { District } from '../models/District';
import { BaseService, PaginationOptions } from './BaseService';

export type DistrictListOptions = PaginationOptions & { cityId?: number };

export class DistrictService extends BaseService {
  constructor() {
    super(District);
  }

  async getAll(options: DistrictListOptions = {}) {
    const { data, pagination } = await this.findAllPaginated<any>(options);

    const districts = await Promise.all(
      data.map(async (district) => {
        const city = await this.findCityName(district.cityId);
        return { ...district, cityName: city };
      })
    );

    return { data: districts, pagination };
  }

  protected override buildSearchWhereClause(
    searchParam?: string,
    options?: DistrictListOptions
  ): SQL | undefined {
    const cityCondition =
      options?.cityId !== undefined ? sql`${District.cityId} = ${options.cityId}` : undefined;

    if (!searchParam || searchParam.trim() === '') {
      return cityCondition;
    }

    const searchTerm = `%${searchParam}%`;
    const searchCondition = sql`${District.name} LIKE ${searchTerm}`;

    return cityCondition ? sql`${cityCondition} AND (${searchCondition})` : searchCondition;
  }

  async getOne(filter: { id?: number; name?: string }): Promise<any | undefined> {
    const { id, name } = filter;
    const conditions: any[] = [];

    if (id !== undefined) {
      conditions.push(sql`${District.id} = ${id}`);
    }
    if (name !== undefined) {
      conditions.push(sql`${District.name} = ${name}`);
    }

    const [result] = await db
      .select()
      .from(District)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    if (!result) {
      return null;
    }

    const city = await this.findCityName(result.cityId);

    return { ...result, cityName: city };
  }

  private async findCityName(cityId: number): Promise<string | null> {
    const [city] = await db
      .select({ name: City.name })
      .from(City)
      .where(sql`${City.id} = ${cityId}`)
      .limit(1);

    return city?.name ?? null;
  }

  async create(data: { cityId: number; name: string }, transaction?: any) {
    return await this.save(data, transaction);
  }

  async update(
    id: number,
    data: { cityId?: number; name?: string },
    rowversion: number,
    transaction?: any
  ) {
    return await super.update(id, data, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      cityId: 'City',
      name: 'Name',
    };

    return columnMapping[columnName] || columnName;
  }
}
