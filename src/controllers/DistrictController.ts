import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { CityService } from '../services/CityService';
import { DistrictService } from '../services/DistrictService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class DistrictController extends BaseController {
  constructor(
    private districtService: DistrictService,
    private cityService: CityService
  ) {
    super(districtService, 'District');
  }

  async getAllDistricts(req: Request, res: Response) {
    const { data, pagination } = await this.districtService.getAll(this.extractPagination(req));

    const response = okWithBody({ districts: data, pagination });
    res.json(response);
  }

  async getAllDistrictsByCity(req: Request, res: Response) {
    const { cityId } = req.params;

    validateRequiredField('cityId', cityId);

    const city = await this.cityService.getOne({ id: Number(cityId) });
    if (!city) {
      throw new EntityNotFoundException('City');
    }

    const { data, pagination } = await this.districtService.getAll({
      ...this.extractPagination(req),
      cityId: Number(cityId),
    });

    const response = okWithBody({ districts: data, pagination });
    res.json(response);
  }

  async getOneDistrict(req: Request, res: Response) {
    const { districtId } = req.params;

    validateRequiredField('districtId', districtId);

    const district = await this.districtService.getOne({ id: Number(districtId) });
    if (!district) {
      throw new EntityNotFoundException('District');
    }

    const response = okWithBody({ district });
    res.json(response);
  }

  async createDistrict(req: Request, res: Response) {
    const { cityId, name } = req.body;

    if (!name || name.trim() === '') {
      throw new FieldRequiredException('name');
    }

    validateRequiredField('cityId', cityId);

    const city = await this.cityService.getOne({ id: Number(cityId) });
    if (!city) {
      throw new EntityNotFoundException('City');
    }

    const existingDistrict = await this.districtService.getOne({ name });
    if (existingDistrict) {
      throw new EntityAlreadyExistException('District', name);
    }

    const district = await this.districtService.create({ cityId: Number(cityId), name });

    const response = createdWithBody({ district });
    res.json(response);
  }

  async updateDistrict(req: Request, res: Response) {
    const { districtId } = req.params;
    const { cityId, name, rowversion } = req.body;

    validateRequiredField('districtId', districtId);

    const existingDistrict = await this.districtService.getOne({ id: Number(districtId) });
    if (!existingDistrict) {
      throw new EntityNotFoundException('District');
    }

    if (cityId !== undefined) {
      const city = await this.cityService.getOne({ id: Number(cityId) });
      if (!city) {
        throw new EntityNotFoundException('City');
      }
    }

    if (name) {
      const duplicateDistrict = await this.districtService.getOne({ name });
      if (duplicateDistrict && duplicateDistrict.id !== Number(districtId)) {
        throw new EntityAlreadyExistException('District', name);
      }
    }

    const district = await this.districtService.update(
      Number(districtId),
      { cityId: cityId !== undefined ? Number(cityId) : undefined, name },
      rowversion
    );

    const response = okWithBody({ district });
    res.json(response);
  }

  async deleteDistrict(req: Request, res: Response) {
    const { districtId } = req.params;

    validateRequiredField('districtId', districtId);

    const existingDistrict = await this.districtService.getOne({ id: Number(districtId) });
    if (!existingDistrict) {
      throw new EntityNotFoundException('District');
    }

    await this.districtService.delete(Number(districtId));

    const response = okWithBody({ message: 'District deleted successfully' });
    res.json(response);
  }
}
