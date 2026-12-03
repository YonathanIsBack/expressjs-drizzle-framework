import { sql } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { SalesItem } from '../models/SalesItem';
import { CREATED } from '../constant/status/Sales';
import RecordValidationException from '../exception/RecordValidationException';
import { BaseRecord } from '../types/BaseRecord';
import { BaseService } from './BaseService';

export class SalesItemService extends BaseService {
  constructor() {
    super(SalesItem);
  }

  async getBySalesId(salesId: number) {
    const results = await db
      .select()
      .from(SalesItem)
      .where(sql`${SalesItem.salesId} = ${salesId}`);

    return results;
  }

  async create(
    sales: BaseRecord,
    salesItem: {
      salesId: number;
      itemId: number;
      price: string;
      quantity: string;
      discount: string;
      totalPrice: string;
    },
    transaction?: any
  ) {
    if (sales.status !== CREATED) {
      throw new RecordValidationException('Cannot edit, status has changed!');
    }

    return await this.save(
      {
        salesId: salesItem.salesId,
        itemId: salesItem.itemId,
        price: salesItem.price,
        quantity: salesItem.quantity,
        discount: salesItem.discount,
        totalPrice: salesItem.totalPrice,
      },
      transaction
    );
  }

  async updateChild(
    sales: BaseRecord,
    id: number,
    data: {
      itemId?: number;
      price?: string;
      quantity?: string;
      discount?: string;
      totalPrice?: string;
    },
    rowversion: number,
    transaction?: any
  ) {
    if (sales.status !== CREATED) {
      throw new RecordValidationException('Cannot edit, status has changed!');
    }

    return await super.update(id, data, rowversion, 'update', transaction);
  }
}
