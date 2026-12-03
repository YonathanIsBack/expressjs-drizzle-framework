import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { CategoryService } from '../services/CategoryService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class CategoryController extends BaseController {
  constructor(private categoryService: CategoryService) {
    super(categoryService, 'Category');
  }

  async getAllCategories(req: Request, res: Response) {
    const { data, pagination } = await this.categoryService.getAll(this.extractPagination(req));

    const response = okWithBody({ categories: data, pagination });
    res.json(response);
  }

  async getOneCategory(req: Request, res: Response) {
    const { categoryId } = req.params;

    validateRequiredField('categoryId', categoryId);

    const category = await this.categoryService.getOne({ id: Number(categoryId) });
    if (!category) {
      throw new EntityNotFoundException('Category');
    }

    const response = okWithBody({ category });
    res.json(response);
  }

  async createCategory(req: Request, res: Response) {
    const { name } = req.body;

    if (!name || name.trim() === '') {
      throw new FieldRequiredException('name');
    }

    const existingCategory = await this.categoryService.getOne({ name });
    if (existingCategory) {
      throw new EntityAlreadyExistException('Category', name);
    }

    const category = await this.categoryService.create({ name });

    const response = createdWithBody({ category });
    res.json(response);
  }

  async updateCategory(req: Request, res: Response) {
    const { categoryId } = req.params;
    const { name, rowversion } = req.body;

    validateRequiredField('categoryId', categoryId);

    const existingCategory = await this.categoryService.getOne({ id: Number(categoryId) });
    if (!existingCategory) {
      throw new EntityNotFoundException('Category');
    }

    if (name) {
      const duplicateCategory = await this.categoryService.getOne({ name });
      if (duplicateCategory && duplicateCategory.id !== Number(categoryId)) {
        throw new EntityAlreadyExistException('Category', name);
      }
    }

    const category = await this.categoryService.update(
      Number(categoryId),
      { name },
      rowversion
    );

    const response = okWithBody({ category });
    res.json(response);
  }

  async deleteCategory(req: Request, res: Response) {
    const { categoryId } = req.params;

    validateRequiredField('categoryId', categoryId);

    const existingCategory = await this.categoryService.getOne({ id: Number(categoryId) });
    if (!existingCategory) {
      throw new EntityNotFoundException('Category');
    }

    await this.categoryService.delete(Number(categoryId));

    const response = okWithBody({ message: 'Category deleted successfully' });
    res.json(response);
  }

}
