import { AsyncLocalStorage } from 'node:async_hooks';

export interface AuditSource {
  id: number;
  serviceName: string;
  packageName: string;
}

interface UserContext {
  userId: number;
  username: string;
  url?: string;
  menuUrl?: string;
  source?: AuditSource;
}

export const requestContext = new AsyncLocalStorage<UserContext>();

export const withAuditSource = <T>(source: AuditSource, callback: () => Promise<T>): Promise<T> => {
  const current = requestContext.getStore();

  if (!current) {
    return callback();
  }

  return requestContext.run({ ...current, source }, callback);
};
