import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { PaymentChannel } from '../models/PaymentChannel';
import { BaseService, PaginationOptions } from './BaseService';

export class PaymentChannelService extends BaseService {
  constructor() {
    super(PaymentChannel);
  }

  async getAll(options: PaginationOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  protected override buildSearchWhereClause(searchParam?: string): SQL | undefined {
    if (!searchParam || searchParam.trim() === '') {
      return undefined;
    }

    const searchTerm = `%${searchParam}%`;

    return sql`${PaymentChannel.channelName} LIKE ${searchTerm} OR 
               ${PaymentChannel.accountNumber} LIKE ${searchTerm} OR 
               ${PaymentChannel.accountHolderName} LIKE ${searchTerm}`;
  }

  async getOne(filter: { id?: number; channelName?: string }): Promise<any | undefined> {
    const { id, channelName } = filter;
    const conditions: any[] = [];

    if (id !== undefined) {
      conditions.push(sql`${PaymentChannel.id} = ${id}`);
    }
    if (channelName !== undefined) {
      conditions.push(sql`${PaymentChannel.channelName} = ${channelName}`);
    }

    const [result] = await db
      .select()
      .from(PaymentChannel)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    return result || null;
  }

  async create(
    data: { channelName: string; accountNumber: string; accountHolderName: string },
    transaction?: any
  ) {
    return await this.save(data, transaction);
  }

  async update(
    id: number,
    data: { channelName?: string; accountNumber?: string; accountHolderName?: string },
    rowversion: number,
    transaction?: any
  ) {
    return await super.update(id, data, rowversion, 'update', transaction);
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      channelName: 'Channel Name',
      accountNumber: 'Account Number',
      accountHolderName: 'Account Holder Name',
    };

    return columnMapping[columnName] || columnName;
  }
}
