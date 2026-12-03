import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { SalesPayment } from '../models/SalesPayment';
import { BaseService, PaginationOptions } from './BaseService';

export type SalesPaymentOptions = PaginationOptions & { salesId?: number };

export class SalesPaymentService extends BaseService {
  constructor() {
    super(SalesPayment);
  }

  async getAll(options: SalesPaymentOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  protected override buildSearchWhereClause(searchParam?: string, options?: SalesPaymentOptions): SQL | undefined {
    const salesIdCondition = options?.salesId !== undefined
      ? sql`${SalesPayment.salesId} = ${options.salesId}`
      : undefined;

    if (!searchParam || searchParam.trim() === '') {
      return salesIdCondition;
    }

    const searchTerm = `%${searchParam}%`;

    const searchCondition = sql`${SalesPayment.referenceNo} LIKE ${searchTerm} OR 
               ${SalesPayment.paymentDate} LIKE ${searchTerm} OR 
               ${SalesPayment.paymentChannel} LIKE ${searchTerm} OR 
               ${SalesPayment.accountNumber} LIKE ${searchTerm} OR 
               ${SalesPayment.accountHolderName} LIKE ${searchTerm}`;

    return salesIdCondition ? sql`${salesIdCondition} AND (${searchCondition})` : searchCondition;
  }

  async getBySalesId(salesId: number) {
    const results = await db
      .select()
      .from(SalesPayment)
      .where(sql`${SalesPayment.salesId} = ${salesId}`);

    return results;
  }

  async create(
    salesId: number,
    data: {
      referenceNo: string;
      paymentDate?: Date;
      paymentChannel?: string;
      accountNumber?: string;
      accountHolderName?: string;
    },
    transaction?: any
  ) {
    return await this.save({ ...data, salesId }, transaction);
  }

  async update(
    id: number,
    data: {
      referenceNo?: string;
      paymentDate?: Date;
      paymentChannel?: string;
      accountNumber?: string;
      accountHolderName?: string;
    },
    rowversion: number,
    transaction?: any
  ) {
    return await super.update(id, data, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      referenceNo: 'Reference No',
      paymentDate: 'Payment Date',
      paymentChannel: 'Payment Channel',
      accountNumber: 'Account Number',
      accountHolderName: 'Account Holder Name',
    };

    return columnMapping[columnName] || columnName;
  }
}
