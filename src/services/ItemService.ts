import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { Item } from '../models/Item';
import { BaseService, PaginationOptions } from './BaseService';

export class ItemService extends BaseService {
  constructor() {
    super(Item);
  }

  async getAll(options: PaginationOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  protected override buildSearchWhereClause(searchParam?: string): SQL | undefined {
    if (!searchParam || searchParam.trim() === '') {
      return undefined;
    }

    const searchTerm = `%${searchParam}%`;

    return sql`${Item.name} LIKE ${searchTerm} OR 
               ${Item.quantitySellable} LIKE ${searchTerm} OR 
               ${Item.quantityOnHold} LIKE ${searchTerm} OR 
               ${Item.quantityOnHand} LIKE ${searchTerm}`;
  }

  async getOne(filter: { id?: number; name?: string }): Promise<any | undefined> {
    const { id, name } = filter;
    const conditions: any[] = [];

    if (id !== undefined) {
      conditions.push(sql`${Item.id} = ${id}`);
    }
    if (name !== undefined) {
      conditions.push(sql`${Item.name} = ${name}`);
    }

    const [result] = await db
      .select()
      .from(Item)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    return result ?? undefined;
  }

  async create(
    item: { name: string; categoryId?: number; description?: string },
    transaction?: any
  ) {
    return await this.save(
      {
        ...item,
        quantityOnHand: 0,
        quantityOnHold: 0,
        quantitySellable: 0,
      },
      transaction
    );
  }

  async update(
    id: number,
    item: {
      name?: string;
      categoryId?: number;
      quantityOnHand?: number;
      quantityOnHold?: number;
      quantitySellable?: number;
      description?: string;
    },
    rowversion: number,
    transaction?: any
  ) {
    return await super.update(id, item, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      name: 'Name',
      categoryId: 'Category',
      quantityOnHand: 'Quantity On Hand',
      quantityOnHold: 'Quantity On Hold',
      quantitySellable: 'Quantity Sellable',
    };

    return columnMapping[columnName] || columnName;
  }
}
