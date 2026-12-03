import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { City } from '../models/City';
import { District } from '../models/District';
import { SubDistrict } from '../models/SubDistrict';
import { BaseService, PaginationOptions } from './BaseService';

export type SubDistrictListOptions = PaginationOptions & {
  cityId?: number;
  districtId?: number;
};

export class SubDistrictService extends BaseService {
  constructor() {
    super(SubDistrict);
  }

  async getAll(options: SubDistrictListOptions = {}) {
    const { data, pagination } = await this.findAllPaginated<any>(options);

    const subDistricts = await Promise.all(
      data.map(async (subDistrict) => {
        const cityName = await this.findCityName(subDistrict.cityId);
        const districtName = await this.findDistrictName(subDistrict.districtId);

        return { ...subDistrict, cityName, districtName };
      })
    );

    return { data: subDistricts, pagination };
  }

  protected override buildSearchWhereClause(
    searchParam?: string,
    options?: SubDistrictListOptions
  ): SQL | undefined {
    const conditions: SQL[] = [];

    if (options?.cityId !== undefined) {
      conditions.push(sql`${SubDistrict.cityId} = ${options.cityId}`);
    }

    if (options?.districtId !== undefined) {
      conditions.push(sql`${SubDistrict.districtId} = ${options.districtId}`);
    }

    if (searchParam && searchParam.trim() !== '') {
      const searchTerm = `%${searchParam}%`;
      conditions.push(
        sql`(${SubDistrict.name} LIKE ${searchTerm} OR ${SubDistrict.postCode} LIKE ${searchTerm})`
      );
    }

    if (conditions.length === 0) {
      return undefined;
    }

    return sql.join(conditions, sql` AND `);
  }

  async getOne(filter: { id?: number; name?: string }): Promise<any | undefined> {
    const { id, name } = filter;
    const conditions: any[] = [];

    if (id !== undefined) {
      conditions.push(sql`${SubDistrict.id} = ${id}`);
    }
    if (name !== undefined) {
      conditions.push(sql`${SubDistrict.name} = ${name}`);
    }

    const [result] = await db
      .select()
      .from(SubDistrict)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    if (!result) {
      return null;
    }

    const cityName = await this.findCityName(result.cityId);
    const districtName = await this.findDistrictName(result.districtId);

    return { ...result, cityName, districtName };
  }

  private async findCityName(cityId: number): Promise<string | null> {
    const [city] = await db
      .select({ name: City.name })
      .from(City)
      .where(sql`${City.id} = ${cityId}`)
      .limit(1);

    return city?.name ?? null;
  }

  private async findDistrictName(districtId: number): Promise<string | null> {
    const [district] = await db
      .select({ name: District.name })
      .from(District)
      .where(sql`${District.id} = ${districtId}`)
      .limit(1);

    return district?.name ?? null;
  }

  async create(
    data: { cityId: number; districtId: number; postCode?: string; name: string },
    transaction?: any
  ) {
    return await this.save(data, transaction);
  }

  async update(
    id: number,
    data: { cityId?: number; districtId?: number; postCode?: string; name?: string },
    rowversion: number,
    transaction?: any
  ) {
    return await super.update(id, data, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      cityId: 'City',
      districtId: 'District',
      postCode: 'Post Code',
      name: 'Name',
    };

    return columnMapping[columnName] || columnName;
  }
}
