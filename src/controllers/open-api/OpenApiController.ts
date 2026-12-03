import { Request, Response } from 'express';
import EntityNotFoundException from '../../exception/EntityNotFoundException';
import { okWithBody } from '../../responseBuilder';
import { ItemService } from '../../services/ItemService';
import { validateRequiredField } from '../../utils/validations';

export class OpenApiController {
  constructor(private itemService: ItemService) {}

  async getItems(req: Request, res: Response) {
    const { data, pagination } = await this.itemService.getAll({
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });

    const response = okWithBody({ items: data, pagination });
    res.json(response);
  }

  async getItemById(req: Request, res: Response) {
    const { itemId } = req.params;

    validateRequiredField('itemId', itemId);

    const item = await this.itemService.getOne({ id: Number(itemId) });
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const response = okWithBody({ item });
    res.json(response);
  }
}
