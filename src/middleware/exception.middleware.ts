import { StatusCodes } from 'http-status-codes';
import BaseException from '../exception/BaseException';
import { internalServerError, withStatusCode } from '../responseBuilder';
import { logError } from '../utils/logger';

export const errorMiddleware = (errorException: BaseException, _: any, response: any, __: any) => {
  const { statusCode, message, stack, name, cause } = errorException;

  logError('Request error occurred', {
    statusCode: statusCode ?? null,
    stack,
    cause,
    message,
    name,
  });

  if (statusCode == null) {
    return response
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json(internalServerError({ cause: errorException.message }));
  }

  return response.status(statusCode).json(withStatusCode(statusCode, message, { message }));
};
