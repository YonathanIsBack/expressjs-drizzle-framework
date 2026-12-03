import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { CityService } from '../services/CityService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class CityController extends BaseController {
  constructor(private cityService: CityService) {
    super(cityService, 'City');
  }

  async getAllCities(req: Request, res: Response) {
    const { data, pagination } = await this.cityService.getAll(this.extractPagination(req));

    const response = okWithBody({ cities: data, pagination });
    res.json(response);
  }

  async getOneCity(req: Request, res: Response) {
    const { cityId } = req.params;

    validateRequiredField('cityId', cityId);

    const city = await this.cityService.getOne({ id: Number(cityId) });
    if (!city) {
      throw new EntityNotFoundException('City');
    }

    const response = okWithBody({ city });
    res.json(response);
  }

  async createCity(req: Request, res: Response) {
    const { name } = req.body;

    if (!name || name.trim() === '') {
      throw new FieldRequiredException('name');
    }

    const existingCity = await this.cityService.getOne({ name });
    if (existingCity) {
      throw new EntityAlreadyExistException('City', name);
    }

    const city = await this.cityService.create({ name });

    const response = createdWithBody({ city });
    res.json(response);
  }

  async updateCity(req: Request, res: Response) {
    const { cityId } = req.params;
    const { name, rowversion } = req.body;

    validateRequiredField('cityId', cityId);

    const existingCity = await this.cityService.getOne({ id: Number(cityId) });
    if (!existingCity) {
      throw new EntityNotFoundException('City');
    }

    if (name) {
      const duplicateCity = await this.cityService.getOne({ name });
      if (duplicateCity && duplicateCity.id !== Number(cityId)) {
        throw new EntityAlreadyExistException('City', name);
      }
    }

    const city = await this.cityService.update(Number(cityId), { name }, rowversion);

    const response = okWithBody({ city });
    res.json(response);
  }

  async deleteCity(req: Request, res: Response) {
    const { cityId } = req.params;

    validateRequiredField('cityId', cityId);

    const existingCity = await this.cityService.getOne({ id: Number(cityId) });
    if (!existingCity) {
      throw new EntityNotFoundException('City');
    }

    await this.cityService.delete(Number(cityId));

    const response = okWithBody({ message: 'City deleted successfully' });
    res.json(response);
  }
}
