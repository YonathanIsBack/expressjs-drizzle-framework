import { StatusCodes } from 'http-status-codes';

export const okWithBody = (body: object | undefined) => ({
  code: StatusCodes.OK,
  message: 'OK',
  ...body,
});

export const createdWithBody = (body: object | undefined) => ({
  code: StatusCodes.CREATED,
  message: 'CREATED',
  ...body,
});

export const badRequest = (body: object) => ({
  code: StatusCodes.BAD_REQUEST,
  message: 'BAD_REQUEST',
  ...body,
});

export const internalServerError = (body: object) => ({
  code: StatusCodes.INTERNAL_SERVER_ERROR,
  message: 'INTERNAL_SERVER_ERROR',
  ...body,
});

export const withStatusCode = (code: number, message: string, body: object) => ({
  code,
  message,
  ...body,
});
