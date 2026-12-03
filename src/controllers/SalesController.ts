import { Request, Response } from 'express';
import { db } from '../configurations/DatabaseConnection';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { SalesService } from '../services/SalesService';
import { SalesItemService } from '../services/SalesItemService';
import { parseDateString, validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class SalesController extends BaseController {
  constructor(
    private salesService: SalesService,
    private salesItemService: SalesItemService
  ) {
    super(salesService, 'Sales');
  }

  async getAllSales(req: Request, res: Response) {
    const { data, pagination } = await this.salesService.getAll(this.extractPagination(req));

    const response = okWithBody({ sales: data, pagination });
    res.json(response);
  }

  async getOneSales(req: Request, res: Response) {
    const { salesId } = req.params;

    validateRequiredField('salesId', salesId);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesItems = await this.salesItemService.getBySalesId(Number(salesId));

    const totalQuantity = salesItems.reduce((total, item) => total + item.quantity, 0);
    const totalDiscount = salesItems.reduce((total, item) => total + parseFloat(item.discount), 0);
    const totalPrice = salesItems.reduce((total, item) => total + parseFloat(item.totalPrice), 0);

    const response = okWithBody({
      sales: {
        ...sales,
        totalQuantity,
        totalDiscount,
        totalPrice,
      },
    });
    res.json(response);
  }

  async createSales(req: Request, res: Response) {
    const { orderDate, paymentDate, deliveryDate, customerId, customerName, address } = req.body;

    validateRequiredField('orderDate', orderDate);
    validateRequiredField('customerName', customerName);

    const parsedOrderDate = parseDateString(orderDate);
    const parsedPaymentDate = paymentDate ? parseDateString(paymentDate) : undefined;
    const parsedDeliveryDate = deliveryDate ? parseDateString(deliveryDate) : undefined;

    const createdSales = await db.transaction(async (tx) =>
      this.salesService.create(
        {
          orderDate: parsedOrderDate,
          paymentDate: parsedPaymentDate,
          deliveryDate: parsedDeliveryDate,
          customerId:
            customerId != null ? Number(customerId) : undefined,
          customerName,
          address,
        },
        tx
      )
    );

    const response = createdWithBody({ sales: createdSales });
    res.json(response);
  }

  async updateSales(req: Request, res: Response) {
    const { salesId } = req.params;
    const { orderDate, paymentDate, deliveryDate, customerId, customerName, address, rowversion } =
      req.body;

    validateRequiredField('salesId', salesId);

    const existingSales = await this.salesService.getOneById(Number(salesId));
    if (!existingSales) {
      throw new EntityNotFoundException('Sales');
    }

    const updatedSales = await db.transaction(async (tx) =>
      this.salesService.update(
        Number(salesId),
        {
          orderDate: orderDate ? parseDateString(orderDate) : undefined,
          paymentDate: paymentDate ? parseDateString(paymentDate) : undefined,
          deliveryDate: deliveryDate ? parseDateString(deliveryDate) : undefined,
          customerId:
            customerId != null ? Number(customerId) : undefined,
          customerName,
          address,
        },
        rowversion,
        'update',
        tx
      )
    );

    const response = okWithBody({ sales: updatedSales });
    res.json(response);
  }

  async deleteSales(req: Request, res: Response) {
    const { salesId } = req.params;

    validateRequiredField('salesId', salesId);

    const existingSales = await this.salesService.getOneById(Number(salesId));
    if (!existingSales) {
      throw new EntityNotFoundException('Sales');
    }

    await this.salesService.delete(Number(salesId));

    const response = okWithBody({ message: 'Sales deleted successfully' });
    res.json(response);
  }

  async getOperations(req: Request, res: Response) {
    const { salesId } = req.params;

    validateRequiredField('salesId', salesId);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const operations = await this.salesService.getOperations(Number(salesId));

    const response = okWithBody({ operations });
    res.json(response);
  }

  async operation(req: Request, res: Response) {
    const { salesId } = req.params;
    const { rowversion, operationName, additionalInformation } = req.body;

    validateRequiredField('salesId', salesId);

    const existingSales = await this.salesService.getOneById(Number(salesId));
    if (!existingSales) {
      throw new EntityNotFoundException('Sales');
    }

    validateRequiredField('operationName', operationName);

    await this.salesService.operation(
      existingSales,
      rowversion,
      operationName,
      additionalInformation
    );

    const response = okWithBody({ message: 'Operation completed successfully' });
    res.json(response);
  }

}
