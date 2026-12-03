import { Request, Response } from 'express';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { CityService } from '../services/CityService';
import { CustomerService } from '../services/CustomerService';
import { DistrictService } from '../services/DistrictService';
import { SubDistrictService } from '../services/SubDistrictService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class CustomerController extends BaseController {
  constructor(
    private customerService: CustomerService,
    private cityService: CityService,
    private districtService: DistrictService,
    private subDistrictService: SubDistrictService
  ) {
    super(customerService, 'Customer');
  }

  async getAllCustomers(req: Request, res: Response) {
    const { data, pagination } = await this.customerService.getAll(this.extractPagination(req));

    const response = okWithBody({ customers: data, pagination });
    res.json(response);
  }

  async getOneCustomer(req: Request, res: Response) {
    const { customerId } = req.params;

    validateRequiredField('customerId', customerId);

    const customer = await this.customerService.getOne({ id: Number(customerId) });
    if (!customer) {
      throw new EntityNotFoundException('Customer');
    }

    const response = okWithBody({ customer });
    res.json(response);
  }

  async createCustomer(req: Request, res: Response) {
    const {
      firstName,
      middleName,
      lastName,
      phoneNumber,
      email,
      fullTextAddress,
      cityId,
      districtId,
      subDistrictId,
    } = req.body;

    if (!firstName || firstName.trim() === '') {
      throw new FieldRequiredException('firstName');
    }

    await this.validateLocation(cityId, districtId, subDistrictId);

    const customer = await this.customerService.create({
      firstName: firstName.trim(),
      middleName,
      lastName,
      phoneNumber,
      email: this.sanitizeEmail(email),
      fullTextAddress: this.sanitizeText(fullTextAddress),
      cityId: cityId != null ? Number(cityId) : undefined,
      districtId: districtId != null ? Number(districtId) : undefined,
      subDistrictId: subDistrictId != null ? Number(subDistrictId) : undefined,
    });

    const response = createdWithBody({ customer });
    res.json(response);
  }

  async updateCustomer(req: Request, res: Response) {
    const { customerId } = req.params;
    const {
      firstName,
      middleName,
      lastName,
      phoneNumber,
      email,
      fullTextAddress,
      cityId,
      districtId,
      subDistrictId,
      rowversion,
    } = req.body;

    validateRequiredField('customerId', customerId);

    const existingCustomer = await this.customerService.getOne({ id: Number(customerId) });
    if (!existingCustomer) {
      throw new EntityNotFoundException('Customer');
    }

    await this.validateLocation(cityId, districtId, subDistrictId);

    const customer = await this.customerService.update(
      Number(customerId),
      {
        firstName,
        middleName,
        lastName,
        phoneNumber,
        email: this.sanitizeEmail(email),
        fullTextAddress: this.sanitizeText(fullTextAddress),
        cityId: cityId != null ? Number(cityId) : undefined,
        districtId: districtId != null ? Number(districtId) : undefined,
        subDistrictId: subDistrictId != null ? Number(subDistrictId) : undefined,
      },
      rowversion
    );

    const response = okWithBody({ customer });
    res.json(response);
  }

  async deleteCustomer(req: Request, res: Response) {
    const { customerId } = req.params;

    validateRequiredField('customerId', customerId);

    const existingCustomer = await this.customerService.getOne({ id: Number(customerId) });
    if (!existingCustomer) {
      throw new EntityNotFoundException('Customer');
    }

    await this.customerService.delete(Number(customerId));

    const response = okWithBody({ message: 'Customer deleted successfully' });
    res.json(response);
  }

  private async validateLocation(
    cityId?: number,
    districtId?: number,
    subDistrictId?: number
  ): Promise<void> {
    if (cityId != null) {
      const city = await this.cityService.getOne({ id: Number(cityId) });
      if (!city) {
        throw new EntityNotFoundException('City');
      }
    }

    if (districtId != null) {
      const district = await this.districtService.getOne({ id: Number(districtId) });
      if (!district) {
        throw new EntityNotFoundException('District');
      }
    }

    if (subDistrictId != null) {
      const subDistrict = await this.subDistrictService.getOne({ id: Number(subDistrictId) });
      if (!subDistrict) {
        throw new EntityNotFoundException('Sub District');
      }
    }
  }

  private sanitizeEmail(email?: string): string | undefined {
    if (email == null) {
      return undefined;
    }

    const sanitized = email.trim().replace(/[<>'"`;]/g, '');

    return sanitized === '' ? undefined : sanitized;
  }

  private sanitizeText(value?: string): string | undefined {
    if (value == null) {
      return undefined;
    }

    return value.trim().replace(/[<>]/g, '');
  }
}
