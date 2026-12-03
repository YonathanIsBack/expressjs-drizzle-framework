import { StatusCodes } from 'http-status-codes';
import BaseException from './BaseException';

export default class SessionTokenNotValidException extends BaseException {
  constructor() {
    super(StatusCodes.UNAUTHORIZED, 'Token no longer valid');
  }
}
