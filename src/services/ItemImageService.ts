import { sql } from 'drizzle-orm';
import { db } from '../configurations/DatabaseConnection';
import { ItemImage } from '../models/ItemImage';
import { BaseService } from './BaseService';

export class ItemImageService extends BaseService {
  constructor() {
    super(ItemImage);
  }

  async getByItemId(itemId: number) {
    const results = await db
      .select()
      .from(ItemImage)
      .where(sql`${ItemImage.itemId} = ${itemId}`);

    return results;
  }

  async createMany(
    images: {
      itemId: number;
      filename: string;
      originalFilename: string;
      mimeType: string;
      imageSize: number;
      path: string;
    }[],
    transaction?: any
  ) {
    const results = await Promise.all(
      images.map(async (image) => {
        return await this.save(image, transaction);
      })
    );

    return results;
  }

  async delete(id: number, transaction?: any): Promise<void> {
    const client = transaction ?? db;
    await client.delete(ItemImage).where(sql`${ItemImage.id} = ${id}`);
  }

  async updateThumbnail(
    id: number,
    itemId: number,
    isThumbnail: number,
    rowversion: number,
    transaction?: any
  ) {
    if (isThumbnail === 1) {
      await this.unFlagThumbnailAllImages(itemId, transaction);
    }

    return await super.update(id, { isThumbnail }, rowversion, 'update', transaction);
  }

  private async unFlagThumbnailAllImages(itemId: number, transaction?: any) {
    const client = transaction ?? db;

    await client
      .update(ItemImage)
      .set({ isThumbnail: 0, updatedAt: sql`now()` })
      .where(sql`${ItemImage.itemId} = ${itemId}`);
  }
}

export const itemImageService = new ItemImageService();
