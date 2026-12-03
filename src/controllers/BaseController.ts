import { Request, Response } from 'express';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import { okWithBody } from '../responseBuilder';
import { BaseService } from '../services/BaseService';
import { auditTrailService } from '../services/AuditTrailService';

export class BaseController {
  constructor(
    protected baseService: BaseService,
    protected serviceName: string
  ) {}

  async getAuditTrails(req: Request, res: Response) {
    const recordId = this.extractRecordId(req);

    const record = await this.baseService.getOneById(recordId);
    if (!record) {
      throw new EntityNotFoundException(this.serviceName);
    }

    const modelName = this.baseService.model[Symbol.for('drizzle:Name')] || this.baseService.model.name;
    const auditTrails = await auditTrailService.getByModelAndRecordId(modelName, recordId);

    const auditTrailsWithExplanation = auditTrails.map((auditTrail) => ({
      ...auditTrail,
      explanation: this.baseService.buildAuditTrailExplanation(auditTrail),
    }));

    const response = okWithBody({ auditTrails: auditTrailsWithExplanation });
    res.json(response);
  }

  protected extractRecordId(req: Request): number {
    const idParam = Object.keys(req.params).find(key => key.endsWith('Id'));
    return Number(req.params[idParam || 0]);
  }

  protected extractPagination(req: Request) {
    const { searchParam, page, limit } = req.query;

    return {
      searchParam:
        typeof searchParam === 'string' && searchParam.trim() !== ''
          ? this.sanitizeSearchParam(searchParam)
          : undefined,
      page: page !== undefined ? Number(page) : undefined,
      limit: limit !== undefined ? Number(limit) : undefined,
    };
  }

  protected sanitizeSearchParam(param: string): string {
    return param.trim().replace(/[<>%'"`;]/g, '');
  }
}