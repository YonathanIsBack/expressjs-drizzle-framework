import { sql } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { AuditTrail } from '../models/AuditTrail';

class AuditTrailService {
  async create(
    data: {
      modelName: string;
      serviceName: string;
      packageName: string;
      recordId: number | null;
      action: string;
      oldRecord: string | null;
      newRecord: string | null;
      userId: number | null;
      username: string | null;
      sourceUrl: string | null;
      sourceMenuUrl: string | null;
      sourceId: number | null;
      sourcePackageName: string | null;
      sourceServiceName: string | null;
    },
    transaction?: any
  ) {
    const client = transaction ?? db;

    await client.insert(AuditTrail).values({
      modelName: data.modelName,
      serviceName: data.serviceName,
      packageName: data.packageName,
      recordId: data.recordId,
      action: data.action,
      oldRecord: data.oldRecord,
      newRecord: data.newRecord,
      userId: data.userId,
      username: data.username,
      sourceUrl: data.sourceUrl,
      sourceMenuUrl: data.sourceMenuUrl,
      sourceId: data.sourceId,
      sourcePackageName: data.sourcePackageName,
      sourceServiceName: data.sourceServiceName,
    });
  }

  async getByModelAndRecordId(modelName: string, recordId: number) {
    const results = await db
      .select()
      .from(AuditTrail)
      .where(sql`${AuditTrail.modelName} = ${modelName} AND ${AuditTrail.recordId} = ${recordId}`)
      .orderBy(sql`${AuditTrail.id} DESC`)
      .limit(10);

    return results;
  }
}

export const auditTrailService = new AuditTrailService();