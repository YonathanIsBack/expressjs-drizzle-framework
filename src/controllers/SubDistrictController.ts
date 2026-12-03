import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { CityService } from '../services/CityService';
import { DistrictService } from '../services/DistrictService';
import { SubDistrictService } from '../services/SubDistrictService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class SubDistrictController extends BaseController {
  constructor(
    private subDistrictService: SubDistrictService,
    private districtService: DistrictService,
    private cityService: CityService
  ) {
    super(subDistrictService, 'Sub District');
  }

  async getAllSubDistricts(req: Request, res: Response) {
    const { data, pagination } = await this.subDistrictService.getAll(this.extractPagination(req));

    const response = okWithBody({ subDistricts: data, pagination });
    res.json(response);
  }

  async getAllSubDistrictsByDistrict(req: Request, res: Response) {
    const { cityId, districtId } = req.params;

    validateRequiredField('cityId', cityId);
    validateRequiredField('districtId', districtId);

    const city = await this.cityService.getOne({ id: Number(cityId) });
    if (!city) {
      throw new EntityNotFoundException('City');
    }

    const district = await this.districtService.getOne({ id: Number(districtId) });
    if (!district || district.cityId !== Number(cityId)) {
      throw new EntityNotFoundException('District');
    }

    const { data, pagination } = await this.subDistrictService.getAll({
      ...this.extractPagination(req),
      cityId: Number(cityId),
      districtId: Number(districtId),
    });

    const response = okWithBody({ subDistricts: data, pagination });
    res.json(response);
  }

  async getOneSubDistrict(req: Request, res: Response) {
    const { subDistrictId } = req.params;

    validateRequiredField('subDistrictId', subDistrictId);

    const subDistrict = await this.subDistrictService.getOne({ id: Number(subDistrictId) });
    if (!subDistrict) {
      throw new EntityNotFoundException('Sub District');
    }

    const response = okWithBody({ subDistrict });
    res.json(response);
  }

  async createSubDistrict(req: Request, res: Response) {
    const { cityId, districtId, postCode, name } = req.body;

    if (!name || name.trim() === '') {
      throw new FieldRequiredException('name');
    }

    validateRequiredField('cityId', cityId);
    validateRequiredField('districtId', districtId);

    const city = await this.cityService.getOne({ id: Number(cityId) });
    if (!city) {
      throw new EntityNotFoundException('City');
    }

    const district = await this.districtService.getOne({ id: Number(districtId) });
    if (!district) {
      throw new EntityNotFoundException('District');
    }

    const subDistrict = await this.subDistrictService.create({
      cityId: Number(cityId),
      districtId: Number(districtId),
      postCode,
      name,
    });

    const response = createdWithBody({ subDistrict });
    res.json(response);
  }

  async updateSubDistrict(req: Request, res: Response) {
    const { subDistrictId } = req.params;
    const { cityId, districtId, postCode, name, rowversion } = req.body;

    validateRequiredField('subDistrictId', subDistrictId);

    const existingSubDistrict = await this.subDistrictService.getOne({
      id: Number(subDistrictId),
    });
    if (!existingSubDistrict) {
      throw new EntityNotFoundException('Sub District');
    }

    if (cityId !== undefined) {
      const city = await this.cityService.getOne({ id: Number(cityId) });
      if (!city) {
        throw new EntityNotFoundException('City');
      }
    }

    if (districtId !== undefined) {
      const district = await this.districtService.getOne({ id: Number(districtId) });
      if (!district) {
        throw new EntityNotFoundException('District');
      }
    }

    const subDistrict = await this.subDistrictService.update(
      Number(subDistrictId),
      {
        cityId: cityId !== undefined ? Number(cityId) : undefined,
        districtId: districtId !== undefined ? Number(districtId) : undefined,
        postCode,
        name,
      },
      rowversion
    );

    const response = okWithBody({ subDistrict });
    res.json(response);
  }

  async deleteSubDistrict(req: Request, res: Response) {
    const { subDistrictId } = req.params;

    validateRequiredField('subDistrictId', subDistrictId);

    const existingSubDistrict = await this.subDistrictService.getOne({
      id: Number(subDistrictId),
    });
    if (!existingSubDistrict) {
      throw new EntityNotFoundException('Sub District');
    }

    await this.subDistrictService.delete(Number(subDistrictId));

    const response = okWithBody({ message: 'Sub District deleted successfully' });
    res.json(response);
  }
}
