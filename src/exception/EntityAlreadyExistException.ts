import { StatusCodes } from 'http-status-codes';
import BaseException from './BaseException';

export default class EntityAlreadyExistException extends BaseException {
  constructor(entity: string, entityName: string) {
    super(StatusCodes.BAD_REQUEST, `${entity} ${entityName} already exist`);
  }
}
