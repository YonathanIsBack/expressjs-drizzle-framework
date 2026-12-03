import { StatusCodes } from 'http-status-codes';
import BaseException from './BaseException';

export default class FieldRequiredException extends BaseException {
  constructor(fieldName: string) {
    super(StatusCodes.BAD_REQUEST, `Field ${fieldName} is required and cannot be empty`);
  }
}
