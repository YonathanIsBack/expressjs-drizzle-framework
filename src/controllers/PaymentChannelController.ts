import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { PaymentChannelService } from '../services/PaymentChannelService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class PaymentChannelController extends BaseController {
  constructor(private paymentChannelService: PaymentChannelService) {
    super(paymentChannelService, 'Payment Channel');
  }

  async getAllPaymentChannels(req: Request, res: Response) {
    const { data, pagination } = await this.paymentChannelService.getAll(this.extractPagination(req));

    const response = okWithBody({ paymentChannels: data, pagination });
    res.json(response);
  }

  async getOnePaymentChannel(req: Request, res: Response) {
    const { paymentChannelId } = req.params;

    validateRequiredField('paymentChannelId', paymentChannelId);

    const paymentChannel = await this.paymentChannelService.getOne({ id: Number(paymentChannelId) });
    if (!paymentChannel) {
      throw new EntityNotFoundException('Payment Channel');
    }

    const response = okWithBody({ paymentChannel });
    res.json(response);
  }

  async createPaymentChannel(req: Request, res: Response) {
    const { channelName, accountNumber, accountHolderName } = req.body;

    validateRequiredField('channelName', channelName);
    validateRequiredField('accountNumber', accountNumber);
    validateRequiredField('accountHolderName', accountHolderName);

    const existingChannel = await this.paymentChannelService.getOne({ channelName });
    if (existingChannel) {
      throw new EntityAlreadyExistException('Payment Channel', channelName);
    }

    const paymentChannel = await this.paymentChannelService.create({
      channelName,
      accountNumber,
      accountHolderName,
    });

    const response = createdWithBody({ paymentChannel });
    res.json(response);
  }

  async updatePaymentChannel(req: Request, res: Response) {
    const { paymentChannelId } = req.params;
    const { channelName, accountNumber, accountHolderName, rowversion } = req.body;

    validateRequiredField('paymentChannelId', paymentChannelId);

    const existingChannel = await this.paymentChannelService.getOne({ id: Number(paymentChannelId) });
    if (!existingChannel) {
      throw new EntityNotFoundException('Payment Channel');
    }

    if (channelName) {
      const duplicateChannel = await this.paymentChannelService.getOne({ channelName });
      if (duplicateChannel && duplicateChannel.id !== Number(paymentChannelId)) {
        throw new EntityAlreadyExistException('Payment Channel', channelName);
      }
    }

    const paymentChannel = await this.paymentChannelService.update(
      Number(paymentChannelId),
      { channelName, accountNumber, accountHolderName },
      rowversion
    );

    const response = okWithBody({ paymentChannel });
    res.json(response);
  }

  async deletePaymentChannel(req: Request, res: Response) {
    const { paymentChannelId } = req.params;

    validateRequiredField('paymentChannelId', paymentChannelId);

    const existingChannel = await this.paymentChannelService.getOne({ id: Number(paymentChannelId) });
    if (!existingChannel) {
      throw new EntityNotFoundException('Payment Channel');
    }

    await this.paymentChannelService.delete(Number(paymentChannelId));

    const response = okWithBody({ message: 'Payment Channel deleted successfully' });
    res.json(response);
  }

}
