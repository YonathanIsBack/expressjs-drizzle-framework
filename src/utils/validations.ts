import BaseException from '../exception/BaseException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { BaseService } from '../services/BaseService';

export const validateRequiredField = (fieldName: string, value: string | number): void => {
  if (value == null) {
    throw new FieldRequiredException(fieldName);
  }

  if (typeof value === 'number') {
    return;
  }

  if (value.trim() === '') {
    throw new FieldRequiredException(fieldName);
  }
};

export const validateItemExists = async (service: BaseService, itemId: number): Promise<void> => {
  const item = await service.getOneById(itemId);
  if (!item) {
    throw new EntityNotFoundException('Item');
  }
};

export const validateDateRange = (validFrom: Date, validTo: Date): void => {
  if (validFrom >= validTo) {
    throw new BaseException(400, 'Valid From must be before Valid To');
  }
};

export type DateFormat = 'iso' | 'dd-mm-yyyy';

export const parseDateString = (dateString: string, format: DateFormat = 'iso'): Date => {
  if (format === 'iso') {
    return new Date(dateString);
  }

  const [day, month, year] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};
