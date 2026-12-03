import { Request, Response } from 'express';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { SalesPaymentService } from '../services/SalesPaymentService';
import { SalesService } from '../services/SalesService';
import { parseDateString, validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class SalesPaymentController extends BaseController {
  constructor(
    private salesPaymentService: SalesPaymentService,
    private salesService: SalesService
  ) {
    super(salesPaymentService, 'Sales Payment');
  }

  async getSalesPayments(req: Request, res: Response) {
    const { salesId } = req.params;

    validateRequiredField('salesId', salesId);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const { data, pagination } = await this.salesPaymentService.getAll({
      ...this.extractPagination(req),
      salesId: Number(salesId),
    });

    const response = okWithBody({ salesPayments: data, pagination });
    res.json(response);
  }

  async getOneSalesPayment(req: Request, res: Response) {
    const { salesId, salesPaymentId } = req.params;

    validateRequiredField('salesId', salesId);
    validateRequiredField('salesPaymentId', salesPaymentId);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesPayment = await this.salesPaymentService.getOneById(Number(salesPaymentId));
    if (!salesPayment || (salesPayment as any).salesId !== Number(salesId)) {
      throw new EntityNotFoundException('Sales Payment');
    }

    const response = okWithBody({ salesPayment });
    res.json(response);
  }

  async createSalesPayment(req: Request, res: Response) {
    const { salesId } = req.params;
    const { referenceNo, paymentDate, paymentChannel, accountNumber, accountHolderName } = req.body;

    validateRequiredField('salesId', salesId);
    validateRequiredField('referenceNo', referenceNo);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesPayment = await this.salesPaymentService.create(Number(salesId), {
      referenceNo,
      paymentDate: paymentDate ? parseDateString(paymentDate) : undefined,
      paymentChannel,
      accountNumber,
      accountHolderName,
    });

    const response = createdWithBody({ salesPayment });
    res.json(response);
  }

  async updateSalesPayment(req: Request, res: Response) {
    const { salesId, salesPaymentId } = req.params;
    const { referenceNo, paymentDate, paymentChannel, accountNumber, accountHolderName, rowversion } = req.body;

    validateRequiredField('salesId', salesId);
    validateRequiredField('salesPaymentId', salesPaymentId);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesPayment = await this.salesPaymentService.getOneById(Number(salesPaymentId));
    if (!salesPayment || (salesPayment as any).salesId !== Number(salesId)) {
      throw new EntityNotFoundException('Sales Payment');
    }

    const updatedSalesPayment = await this.salesPaymentService.update(
      Number(salesPaymentId),
      {
        referenceNo,
        paymentDate: paymentDate ? parseDateString(paymentDate) : undefined,
        paymentChannel,
        accountNumber,
        accountHolderName,
      },
      rowversion
    );

    const response = okWithBody({ salesPayment: updatedSalesPayment });
    res.json(response);
  }

  async deleteSalesPayment(req: Request, res: Response) {
    const { salesId, salesPaymentId } = req.params;

    validateRequiredField('salesId', salesId);
    validateRequiredField('salesPaymentId', salesPaymentId);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesPayment = await this.salesPaymentService.getOneById(Number(salesPaymentId));
    if (!salesPayment || (salesPayment as any).salesId !== Number(salesId)) {
      throw new EntityNotFoundException('Sales Payment');
    }

    await this.salesPaymentService.delete(Number(salesPaymentId));

    const response = okWithBody({ message: 'Sales Payment deleted successfully' });
    res.json(response);
  }

}
