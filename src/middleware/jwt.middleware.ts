import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import SessionTokenNotValidException from '../exception/SessionTokenNotValidException';
import { requestContext } from '../utils/RequestContext';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';

const EXCLUDED_PATHS = [
  { method: 'POST', path: '/login' },
  { method: 'POST', path: '/user' },
  { method: 'POST', path: '/user/authenticate' },
];

export const jwtMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const isExcluded = EXCLUDED_PATHS.some(
    (excluded) => req.method === excluded.method && req.path === excluded.path
  );

  if (isExcluded) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new SessionTokenNotValidException();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    (req as any).user = decoded;

    requestContext.run(
      {
        userId: decoded.id,
        username: decoded.username,
        url: req.originalUrl,
        menuUrl: req.header('X-Menu-Url') || undefined,
      },
      () => {
        next();
      }
    );
  } catch (error) {
    throw new SessionTokenNotValidException();
  }
};