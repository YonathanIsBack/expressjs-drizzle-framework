import { Request, Response } from 'express';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FileUploadTypeException from '../exception/FileUploadTypeExcetion';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { ItemService } from '../services/ItemService';
import { itemImageService } from '../services/ItemImageService';
import { validateRequiredField } from '../utils/validations';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

export class ItemImageController {
  constructor(private itemService: ItemService) {}

  async uploadImages(req: Request, res: Response) {
    const { itemId } = req.params;

    validateRequiredField('itemId', itemId);

    const item = await this.itemService.getOneById(Number(itemId));
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      throw new Error('No images uploaded');
    }

    const invalidFiles = files.filter((file) => !ALLOWED_MIME_TYPES.includes(file.mimetype));

    if (invalidFiles.length > 0) {
      throw new FileUploadTypeException(ALLOWED_EXTENSIONS);
    }

    const uploadDir = path.join(process.cwd(), 'uploads', 'items', itemId);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const imageRecords = await Promise.all(
      files.map(async (file) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const compressedFilename = `${uniqueSuffix}-compressed.jpg`;
        const filePath = path.join(uploadDir, compressedFilename);

        await sharp(file.buffer)
          .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 80 })
          .toFile(filePath);

        const stats = fs.statSync(filePath);

        return {
          itemId: Number(itemId),
          filename: compressedFilename,
          originalFilename: file.originalname,
          mimeType: file.mimetype,
          imageSize: stats.size,
          path: `uploads/items/${itemId}/${compressedFilename}`,
        };
      })
    );

    const savedImages = await itemImageService.createMany(imageRecords);

    const response = createdWithBody({ images: savedImages });
    res.json(response);
  }

  async getItemImages(req: Request, res: Response) {
    const { itemId } = req.params;

    validateRequiredField('itemId', itemId);

    const item = await this.itemService.getOneById(Number(itemId));
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const images = await itemImageService.getByItemId(Number(itemId));

    const response = okWithBody({ images });
    res.json(response);
  }

  async deleteImage(req: Request, res: Response) {
    const { itemId, imageId } = req.params;

    validateRequiredField('itemId', itemId);
    validateRequiredField('imageId', imageId);

    const item = await this.itemService.getOneById(Number(itemId));
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const image: any = await itemImageService.getOneById(Number(imageId));
    if (!image) {
      throw new EntityNotFoundException('Item Image');
    }

    const filePath = path.join(process.cwd(), image.path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await itemImageService.delete(Number(imageId));

    const response = okWithBody({ message: 'Image deleted successfully' });
    res.json(response);
  }

  async getOneImage(req: Request, res: Response) {
    const { itemId, imageId } = req.params;

    validateRequiredField('itemId', itemId);
    validateRequiredField('imageId', imageId);

    const item = await this.itemService.getOneById(Number(itemId));
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const image = await itemImageService.getOneById(Number(imageId));
    if (!image) {
      throw new EntityNotFoundException('Item Image');
    }

    const response = okWithBody({ image });
    res.json(response);
  }

  async updateThumbnail(req: Request, res: Response) {
    const { itemId, imageId } = req.params;
    const { isThumbnail, rowversion } = req.body;

    validateRequiredField('itemId', itemId);
    validateRequiredField('imageId', imageId);
    validateRequiredField('isThumbnail', isThumbnail);

    const item = await this.itemService.getOneById(Number(itemId));
    if (!item) {
      throw new EntityNotFoundException('Item');
    }

    const image = await itemImageService.getOneById(Number(imageId));
    if (!image) {
      throw new EntityNotFoundException('Item Image');
    }

    const updatedImage = await itemImageService.updateThumbnail(
      Number(imageId),
      Number(itemId),
      isThumbnail,
      rowversion
    );

    const response = okWithBody({ image: updatedImage });
    res.json(response);
  }
}
