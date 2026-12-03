import { StatusCodes } from 'http-status-codes';
import BaseException from './BaseException';

export default class RecordIsUsedException extends BaseException {
  constructor(childTableName: string) {
    super(StatusCodes.BAD_REQUEST, `Record is being used by ${childTableName}`);
  }
}
