import { StatusCodes } from 'http-status-codes';
import BaseException from './BaseException';

export default class RecordValidationException extends BaseException {
  constructor(message: string) {
    super(StatusCodes.BAD_REQUEST, message);
  }
}
