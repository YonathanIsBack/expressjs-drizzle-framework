import { Request, Response } from 'express';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { ItemService } from '../services/ItemService';
import { SalesService } from '../services/SalesService';
import { SalesItemService } from '../services/SalesItemService';

export class SalesItemController {
  constructor(
    private salesItemService: SalesItemService,
    private salesService: SalesService,
    private itemService: ItemService
  ) {}

  async getSalesItems(req: Request, res: Response) {
    const { salesId } = req.params;

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesItems = await this.salesItemService.getBySalesId(Number(salesId));

    const salesItemsWithItem = await Promise.all(
      salesItems.map(async (salesItem) => {
        const item = await this.itemService.getOne({ id: salesItem.itemId });
        return { ...salesItem, item };
      })
    );

    const response = okWithBody({ salesItem: salesItemsWithItem });
    res.json(response);
  }

  async createSalesItem(req: Request, res: Response) {
    const { salesId } = req.params;
    const { itemId, price, quantity, discount, totalPrice } = req.body;

    this.validateRequiredFields(salesId, itemId, price, quantity, discount, totalPrice);

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const item = await this.itemService.getOneById(Number(itemId));
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const salesItem = await this.salesItemService.create(sales, {
      salesId: Number(salesId),
      itemId: Number(itemId),
      price,
      quantity,
      discount,
      totalPrice,
    });

    const response = createdWithBody({ salesItem });
    res.json(response);
  }

  async updateSalesItem(req: Request, res: Response) {
    const { salesId, salesItemId } = req.params;
    const { itemId, price, quantity, discount, totalPrice, rowversion } = req.body;

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const existingSalesItem = await this.salesItemService.getOneById(Number(salesItemId));
    if (!existingSalesItem) {
      throw new EntityNotFoundException('Sales Item');
    }

    if (itemId) {
      const item = await this.itemService.getOneById(Number(itemId));
      if (!item) {
        throw new EntityNotFoundException('Item');
      }
    }

    const updatedSalesItem = await this.salesItemService.updateChild(
      sales,
      Number(salesItemId),
      {
        itemId: itemId ? Number(itemId) : undefined,
        price,
        quantity,
        discount,
        totalPrice,
      },
      rowversion
    );

    const response = okWithBody({ salesItem: updatedSalesItem });
    res.json(response);
  }

  async getOneSalesItem(req: Request, res: Response) {
    const { salesId, salesItemId } = req.params;

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const salesItem: any = await this.salesItemService.getOneById(Number(salesItemId));
    if (!salesItem) {
      throw new EntityNotFoundException('Sales Item');
    }

    const item = await this.itemService.getOne({ id: salesItem.itemId });

    const response = okWithBody({ salesItem: { ...salesItem, item } });
    res.json(response);
  }

  async deleteSalesItem(req: Request, res: Response) {
    const { salesId, salesItemId } = req.params;

    const sales = await this.salesService.getOneById(Number(salesId));
    if (!sales) {
      throw new EntityNotFoundException('Sales');
    }

    const existingSalesItem = await this.salesItemService.getOneById(Number(salesItemId));
    if (!existingSalesItem) {
      throw new EntityNotFoundException('Sales Item');
    }

    await this.salesItemService.delete(Number(salesItemId));

    const response = okWithBody({ message: 'Sales Item deleted successfully' });
    res.json(response);
  }

  private validateRequiredFields(
    salesId: string,
    itemId: string,
    price: string,
    quantity: string,
    discount: string,
    totalPrice: string
  ): void {
    if (!salesId) {
      throw new FieldRequiredException('salesId');
    }
    if (!itemId) {
      throw new FieldRequiredException('itemId');
    }
    if (!price) {
      throw new FieldRequiredException('price');
    }
    if (!quantity) {
      throw new FieldRequiredException('quantity');
    }
    if (discount == null) {
      throw new FieldRequiredException('discount');
    }
    if (!totalPrice) {
      throw new FieldRequiredException('totalPrice');
    }
  }
}
