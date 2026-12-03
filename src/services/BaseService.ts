import { SQL, sql } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { MODEL_NAMES } from '../constant/ModelNames';
import BaseException from '../exception/BaseException';
import RecordIsUsedException from '../exception/RecordIsUsedException';
import { BaseRecord } from '../types/BaseRecord';
import { AuditSource, requestContext } from '../utils/RequestContext';
import { auditTrailService } from './AuditTrailService';

export type Operation = {
  operationName: string;
  operationDisplayName: string;
};

export type PaginationOptions = {
  page?: number;
  limit?: number;
  searchParam?: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginatedResult<T> = {
  data: T[];
  pagination: Pagination;
};

export const compareRowVersion = (currentRowVersion: number, incomingRowVersion: number): void => {
  if (currentRowVersion !== incomingRowVersion) {
    throw new BaseException(409, 'Record has been modified by another user');
  }
};

const parseChildTableName = (errorMessage: string): string => {
  const match = errorMessage.match(/`([^`]+_tbl)`/);
  if (match && match[1]) {
    return MODEL_NAMES[match[1]] || match[1];
  }
  return 'another record';
};

export class BaseService {
  model: any;

  constructor(model: any) {
    this.model = model;
  }

  private getClient(transaction?: any) {
    return transaction ?? db;
  }

  async save<T>(
    data: Omit<T, 'id' | 'createdAt' | 'updatedAt' | 'rowversion'>,
    transaction?: any
  ) {
    const client = this.getClient(transaction);

    const [result] = await client
      .insert(this.model)
      .values({ ...data, rowversion: 1 })
      .$returningId();

    const newRecord = await this.getOneById(result.id, transaction);

    await this.saveAuditTrail(newRecord?.id || null, 'save', null, newRecord, transaction);

    return newRecord;
  }

  async update<T>(
    id: number,
    data: Partial<T>,
    incomingRowVersion: number,
    action: string = 'update',
    transaction?: any
  ) {
    const client = this.getClient(transaction);

    const current = await this.getOneById(id, transaction);

    if (!current) {
      throw new BaseException(404, 'Record not found');
    }

    compareRowVersion(current.rowversion, incomingRowVersion);

    await client
      .update(this.model)
      .set({
        ...data,
        rowversion: sql`${this.model.rowversion} + 1`,
        updatedAt: sql`now()`,
      })
      .where(sql`${this.model.id} = ${id}`);

    const updatedRecord = await this.getOneById(id, transaction);

    await this.saveAuditTrail(id, action, current, updatedRecord, transaction);

    return updatedRecord;
  }

  async getOneById(id: number, transaction?: any): Promise<BaseRecord | undefined> {
    const client = this.getClient(transaction);

    const [result] = await client
      .select()
      .from(this.model)
      .where(sql`${this.model.id} = ${id}`)
      .limit(1);

    return result as BaseRecord | undefined;
  }

  async getOne(filter: Record<string, any>): Promise<BaseRecord | undefined> {
    const conditions = Object.entries(filter).map(([key, value]) => {
      return sql`${this.model[key]} = ${value}`;
    });

    const [result] = await db
      .select()
      .from(this.model)
      .where(conditions.length > 0 ? sql`${conditions[0]}` : undefined)
      .limit(1);

    return result as BaseRecord | undefined;
  }

  async delete(id: number): Promise<void> {
    try {
      await db.delete(this.model).where(sql`${this.model.id} = ${id}`);
    } catch (error: any) {
      if (error.cause.code === 'ER_ROW_IS_REFERENCED_2') {
        const childTableName = parseChildTableName(error.cause.message);
        throw new RecordIsUsedException(childTableName);
      }
      throw error;
    }
  }

  async getOperations(id: number): Promise<Operation[]> {
    const record = await this.getOneById(id);

    if (!record) {
      return [];
    }

    return this.buildOperations(record);
  }

  buildOperations(_: BaseRecord): Operation[] {
    return [];
  }

  private async saveAuditTrail(
    recordId: number | null,
    action: string,
    oldRecord: any,
    newRecord: any,
    transaction?: any
  ) {
    const user = requestContext.getStore();
    const modelName = this.model[Symbol.for('drizzle:Name')] || this.model.name;

    await auditTrailService.create(
      {
        modelName,
        serviceName: this.constructor.name,
        packageName: 'src/services/' + this.constructor.name + '.ts',
        recordId,
        action,
        oldRecord: oldRecord ? JSON.stringify(oldRecord) : null,
        newRecord: newRecord ? JSON.stringify(newRecord) : null,
        userId: user?.userId || null,
        username: user?.username || null,
        sourceUrl: user?.url || null,
        sourceMenuUrl: user?.menuUrl || null,
        sourceId: user?.source?.id ?? null,
        sourcePackageName: user?.source?.packageName ?? null,
        sourceServiceName: user?.source?.serviceName ?? null,
      },
      transaction
    );
  }

  protected buildAuditSource(recordId: number): AuditSource {
    return {
      id: recordId,
      serviceName: this.constructor.name,
      packageName: 'src/services/' + this.constructor.name + '.ts',
    };
  }

  protected buildSearchWhereClause(searchParam?: string, _options?: PaginationOptions): SQL | undefined {
    return undefined;
  }

  protected async findAllPaginated<T>(options: PaginationOptions = {}): Promise<PaginatedResult<T>> {
    const whereClause = this.buildSearchWhereClause(options.searchParam, options);
    const page = options.page && options.page > 0 ? options.page : 1;
    const limit = options.limit && options.limit > 0 ? options.limit : 10;
    const offset = (page - 1) * limit;

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(this.model)
      .where(whereClause);

    const total = Number(countResult?.count ?? 0);

    const data = await db
      .select()
      .from(this.model)
      .where(whereClause)
      .orderBy(sql`${this.model.createdAt} DESC`)
      .limit(limit)
      .offset(offset);

    return {
      data: data as T[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  public buildAuditTrailExplanation(auditTrail: any): string {
    if (auditTrail.action === 'save') {
      return '';
    }

    const userActionExplanation = this.buildUserActionExplanation(auditTrail.username, auditTrail.action);
    const differencesExplanation = this.buildDifferencesExplanation(auditTrail.oldRecord, auditTrail.newRecord);

    if (!differencesExplanation) {
      return userActionExplanation;
    }

    return `${userActionExplanation}, ${differencesExplanation}`;
  }

  private buildUserActionExplanation(username: string, action: string): string {
    return `Username ${username} do ${action}`;
  }

  private buildDifferencesExplanation(oldRecord: any, newRecord: any): string {
    if (!oldRecord || !newRecord) {
      return '';
    }

    const oldData = typeof oldRecord === 'string' ? JSON.parse(oldRecord) : oldRecord;
    const newData = typeof newRecord === 'string' ? JSON.parse(newRecord) : newRecord;

    const excludedColumns = ['id', 'rowversion', 'createdAt', 'updatedAt'];
    const differences: string[] = [];

    for (const key of Object.keys(newData)) {
      if (excludedColumns.includes(key)) {
        continue;
      }

      const oldValue = oldData[key];
      const newValue = newData[key];

      if (String(oldValue) !== String(newValue)) {
        const readableColumnName = this.getReadableColumnName(key);
        differences.push(`${readableColumnName} changed from ${oldValue} to ${newValue}`);
      }
    }

    return differences.join(', ');
  }

  protected getReadableColumnName(columnName: string): string {
    return columnName;
  }
}
