import { sql, SQL } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { Sales } from '../models/Sales';
import {
  CANCEL,
  CLOSE,
  DELIVER,
  DELIVERED as ACTION_DELIVERED,
  PAY,
  PAID as ACTION_PAID,
  CONFIRM,
  WAIT_FOR_PAYMENT,
} from '../constant/action/Sales';
import {
  CREATED,
  CANCELLED,
  CLOSED,
  DELIVERED,
  ON_DELIVERY,
  PAID,
  WAITING_FOR_PAYMENT,
  CONFIRMED,
} from '../constant/status/Sales';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import RecordValidationException from '../exception/RecordValidationException';
import { parseDateString } from '../utils/validations';
import { withAuditSource } from '../utils/RequestContext';
import { BaseService, compareRowVersion, Operation, PaginationOptions } from './BaseService';
import { SalesItemService } from './SalesItemService';
import { ItemService } from './ItemService';
import { PaymentChannelService } from './PaymentChannelService';
import { SalesPaymentService } from './SalesPaymentService';
import { CustomerService } from './CustomerService';

const OPERATIONS: Record<string, Operation> = {
  [CONFIRM]: {
    operationName: 'confirm',
    operationDisplayName: 'Confirm',
  },
  [WAIT_FOR_PAYMENT]: {
    operationName: 'waitForPayment',
    operationDisplayName: 'Ask for Payment',
  },
  [PAY]: {
    operationName: 'pay',
    operationDisplayName: 'Pay',
  },
  [ACTION_PAID]: {
    operationName: 'paid',
    operationDisplayName: 'Has Been PAID',
  },
  [DELIVER]: {
    operationName: 'deliver',
    operationDisplayName: 'deliver',
  },
  [ACTION_DELIVERED]: {
    operationName: 'delivered',
    operationDisplayName: 'Has Been DELIVERED',
  },
  [CLOSE]: {
    operationName: 'close',
    operationDisplayName: 'Close',
  },
  [CANCEL]: {
    operationName: 'cancel',
    operationDisplayName: 'Cancel',
  },
};

export class SalesService extends BaseService {
  constructor(
    private salesItemService: SalesItemService,
    private itemService: ItemService,
    private paymentChannelService: PaymentChannelService,
    private salesPaymentService: SalesPaymentService,
    private customerService: CustomerService
  ) {
    super(Sales);
  }

  async getAll(options: PaginationOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  protected override buildSearchWhereClause(searchParam?: string): SQL | undefined {
    if (!searchParam || searchParam.trim() === '') {
      return undefined;
    }

    const searchTerm = `%${searchParam}%`;

    return sql`${Sales.transactionCode} LIKE ${searchTerm} OR 
               ${Sales.customerName} LIKE ${searchTerm} OR 
               ${Sales.orderDate} LIKE ${searchTerm} OR 
               ${Sales.paymentDate} LIKE ${searchTerm} OR 
               ${Sales.deliveryDate} LIKE ${searchTerm} OR 
               ${Sales.status} LIKE ${searchTerm}`;
  }

  async getOne(filter: { id: number }) {
    const [result] = await db
      .select()
      .from(Sales)
      .where(sql`${Sales.id} = ${filter.id}`)
      .limit(1);

    return result || null;
  }

  async create(
    data: {
      orderDate: Date;
      paymentDate?: Date;
      deliveryDate?: Date;
      customerId?: number;
      customerName: string;
      address?: string;
    },
    transaction?: any
  ) {
    const transactionCode = await this.generateTransactionCode(data.orderDate, transaction);

    const customer = await this.resolveCustomer(
      data.customerId,
      data.customerName,
      data.address,
      transaction
    );

    return await this.save(
      {
        orderDate: data.orderDate,
        paymentDate: data.paymentDate,
        deliveryDate: data.deliveryDate,
        customerId: customer.id,
        customerName: customer.name,
        address: customer.address,
        transactionCode,
        status: CREATED,
      },
      transaction
    );
  }

  private async resolveCustomer(
    customerId: number | undefined,
    customerName: string,
    address: string | undefined,
    transaction?: any
  ): Promise<{ id: number; name: string; address: string | undefined }> {
    if (customerId == null) {
      const customer = await this.customerService.create(
        {
          firstName: customerName,
          fullTextAddress: address,
        },
        transaction
      );

      return { id: customer.id, name: customerName, address };
    }

    const customer = await this.customerService.getOne({ id: customerId });
    if (!customer) {
      throw new EntityNotFoundException('Customer');
    }

    return {
      id: customer.id,
      name: customer.fullName,
      address: customer.fullTextAddress ?? undefined,
    };
  }

  private async generateTransactionCode(orderDate: Date, transaction?: any): Promise<string> {
    const client = transaction ?? db;
    const dateStr = orderDate.toISOString().slice(0, 10).replace(/-/g, '');

    const existingSales = await client
      .select({ id: Sales.id })
      .from(Sales)
      .where(sql`DATE(${Sales.orderDate}) = ${orderDate.toISOString().slice(0, 10)}`)
      .for('update');

    const sequence = existingSales.length + 1;
    const sequenceStr = sequence.toString().padStart(3, '0');

    return `TAKEONE-${dateStr}-${sequenceStr}`;
  }

  async update(
    id: number,
    sales: {
      orderDate?: Date;
      paymentDate?: Date;
      deliveryDate?: Date;
      customerId?: number;
      customerName?: string;
      address?: string;
      status?: string;
    },
    rowversion: number,
    action: string = 'update',
    transaction?: any
  ) {
    const existingSales = await this.getOneById(id, transaction);
    if (existingSales && existingSales.status !== CREATED) {
      throw new RecordValidationException('Cannot edit, status has changed!');
    }

    const customer = await this.resolveCustomer(
      sales.customerId,
      sales.customerName ?? (existingSales as any).customerName,
      sales.address,
      transaction
    );

    return await super.update(
      id,
      customer
        ? {
            ...sales,
            customerId: customer.id,
            customerName: customer.name,
            address: customer.address,
          }
        : sales,
      rowversion,
      action,
      transaction
    );
  }

  async operation(
    sales: any,
    rowversion: number,
    operationName: string,
    additionalInformation: any
  ) {
    compareRowVersion(sales.rowversion, rowversion);

    if (operationName === OPERATIONS[CONFIRM].operationName) {
      return await this.confirm(sales);
    }

    if (operationName === OPERATIONS[WAIT_FOR_PAYMENT].operationName) {
      return await this.waitForPayment(sales);
    }

    if (operationName === OPERATIONS[PAY].operationName) {
      return await this.pay(sales, additionalInformation);
    }

    if (operationName === OPERATIONS[DELIVER].operationName) {
      return await this.deliver(sales, additionalInformation);
    }

    if (operationName === OPERATIONS[ACTION_DELIVERED].operationName) {
      return await this.delivered(sales);
    }

    if (operationName === OPERATIONS[CLOSE].operationName) {
      return await this.close(sales);
    }

    if (operationName === OPERATIONS[CANCEL].operationName) {
      return await this.cancel(sales);
    }
  }

  buildOperations(record: any): Operation[] {
    if (record.status === CREATED) {
      return [OPERATIONS[CONFIRM], OPERATIONS[CANCEL]];
    }

    if (record.status === CONFIRMED) {
      return [OPERATIONS[WAIT_FOR_PAYMENT], OPERATIONS[CANCEL]];
    }

    if (record.status === WAITING_FOR_PAYMENT) {
      return [OPERATIONS[PAY]];
    }

    if (record.status === ACTION_PAID) {
      return [OPERATIONS[DELIVER]];
    }

    if (record.status === ON_DELIVERY) {
      return [OPERATIONS[ACTION_DELIVERED]];
    }

    if (record.status === ACTION_DELIVERED) {
      return [OPERATIONS[CLOSE]];
    }

    return [];
  }

  async confirm(sales: any) {
    if (sales.status !== CREATED) {
      throw new RecordValidationException('Cannot confirm, status has changed');
    }

    const salesItems = await this.salesItemService.getBySalesId(sales.id);

    await withAuditSource(this.buildAuditSource(sales.id), async () => {
      for (const salesItem of salesItems) {
        const item: any = await this.itemService.getOneById(salesItem.itemId);
        if (!item) {
          throw new RecordValidationException(`Item not found for sales item ${salesItem.id}`);
        }

        await this.itemService.update(
          salesItem.itemId,
          {
            quantityOnHold: item.quantityOnHold + salesItem.quantity,
            quantitySellable: item.quantitySellable - salesItem.quantity,
          },
          item.rowversion
        );
      }
    });

    await super.update(sales.id, { status: CONFIRMED }, sales.rowversion, 'confirm');
  }

  async waitForPayment(sales: any) {
    if (sales.status !== CONFIRMED) {
      throw new RecordValidationException('Cannot wait for payment, status has changed');
    }

    await super.update(
      sales.id,
      { status: WAITING_FOR_PAYMENT },
      sales.rowversion,
      'waitForPayment'
    );
  }

  async pay(sales: any, additionalInformation: any) {
    if (sales.status !== WAITING_FOR_PAYMENT) {
      throw new RecordValidationException('Cannot pay, status has changed');
    }

    const paymentChannel: any = await this.paymentChannelService.getOneById(
      additionalInformation.paymentChannelId
    );
    if (!paymentChannel) {
      throw new EntityNotFoundException(additionalInformation.paymentChannelName);
    }

    const paymentDate = additionalInformation.paymentDate
      ? parseDateString(additionalInformation.paymentDate)
      : undefined;

    await withAuditSource(this.buildAuditSource(sales.id), async () => {
      await this.salesPaymentService.create(sales.id, {
        referenceNo: additionalInformation.referenceNo,
        paymentDate,
        paymentChannel: paymentChannel.channelName,
        accountNumber: paymentChannel.accountNumber,
        accountHolderName: paymentChannel.accountHolderName,
      });
    });

    await super.update(sales.id, { status: PAID, paymentDate }, sales.rowversion, 'pay');
  }

  async deliver(sales: any, additionalInformation: any) {
    if (sales.status !== ACTION_PAID) {
      throw new RecordValidationException('Cannot deliver, status has changed');
    }

    const deliveryDate = additionalInformation.deliveryDate
      ? parseDateString(additionalInformation.deliveryDate)
      : undefined;

    await super.update(
      sales.id,
      { status: ON_DELIVERY, deliveryDate },
      sales.rowversion,
      'deliver'
    );
  }

  async delivered(sales: any) {
    if (sales.status !== ON_DELIVERY) {
      throw new RecordValidationException('Cannot mark as delivered, status has changed');
    }

    const salesItems = await this.salesItemService.getBySalesId(sales.id);

    await withAuditSource(this.buildAuditSource(sales.id), async () => {
      for (const salesItem of salesItems) {
        const item: any = await this.itemService.getOneById(salesItem.itemId);
        if (!item) {
          throw new RecordValidationException(`Item not found for sales item ${salesItem.id}`);
        }

        await this.itemService.update(
          salesItem.itemId,
          {
            quantityOnHold: item.quantityOnHold - salesItem.quantity,
            quantityOnHand: item.quantityOnHand - salesItem.quantity,
          },
          item.rowversion
        );
      }
    });

    await super.update(sales.id, { status: DELIVERED }, sales.rowversion, 'delivered');
  }

  async close(sales: any) {
    if (sales.status !== ACTION_DELIVERED) {
      throw new RecordValidationException('Cannot close, status has changed');
    }

    await super.update(sales.id, { status: CLOSED }, sales.rowversion, 'close');
  }

  async cancel(sales: any) {
    if (
      sales.status !== CREATED &&
      sales.status !== WAITING_FOR_PAYMENT &&
      sales.status !== ON_DELIVERY
    ) {
      throw new RecordValidationException('Cannot cancel, status has changed');
    }

    await super.update(sales.id, { status: CANCELLED }, sales.rowversion, 'cancel');
  }

  protected override getReadableColumnName(columnName: string): string {
    const columnMapping: Record<string, string> = {
      transactionCode: 'Transaction Code',
      customerName: 'Customer Name',
      orderDate: 'Order Date',
      paymentDate: 'Payment Date',
      deliveryDate: 'Delivery Date',
      address: 'Address',
      status: 'Status',
    };

    return columnMapping[columnName] || columnName;
  }
}
