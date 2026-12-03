import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { ItemService } from '../services/ItemService';
import { validateItemExists, validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class ItemController extends BaseController {
  constructor(private itemService: ItemService) {
    super(itemService, 'Item');
  }

  async getAllItems(req: Request, res: Response) {
    const { data, pagination } = await this.itemService.getAll(this.extractPagination(req));

    const response = okWithBody({ items: data, pagination });
    res.json(response);
  }

  async createItem(req: Request, res: Response) {
    const { name, categoryId, description } = req.body;

    if (!name || name.trim() === '') {
      throw new FieldRequiredException('name');
    }

    const existingItem = await this.itemService.getOne({ name });
    if (existingItem) {
      throw new EntityAlreadyExistException('Item', name);
    }

    const item = { name, categoryId, description: this.sanitizeDescription(description) };
    const createdItem = await this.itemService.create(item);
    const response = createdWithBody({ item: createdItem });
    res.json(response);
  }

  async deleteItem(req: Request, res: Response) {
    const { itemId } = req.params;

    await validateItemExists(this.itemService, Number(itemId));

    await this.itemService.delete(Number(itemId));

    const response = okWithBody({ message: 'Item deleted successfully' });
    res.json(response);
  }

  async updateItem(req: Request, res: Response) {
    const { itemId } = req.params;
    const { name, categoryId, description, rowversion } = req.body;

    validateRequiredField('itemId', itemId);
    await validateItemExists(this.itemService, Number(itemId));

    const updatedItem = await this.itemService.update(
      Number(itemId),
      { name, categoryId, description: this.sanitizeDescription(description) },
      rowversion
    );
    const response = okWithBody({ item: updatedItem });
    res.json(response);
  }

  async getOneItem(req: Request, res: Response) {
    const { itemId } = req.params;

    validateRequiredField('itemId', itemId);
    const item = await this.itemService.getOne({ id: Number(itemId) });

    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const response = okWithBody({ item });
    res.json(response);
  }


  private sanitizeDescription(description?: string): string | undefined {
    if (description == null) {
      return undefined;
    }
    return description.trim().replace(/[<>]/g, '');
  }
}
