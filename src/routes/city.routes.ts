import { Router } from 'express';
import { CityController } from '../controllers/CityController';
import { DistrictController } from '../controllers/DistrictController';
import { SubDistrictController } from '../controllers/SubDistrictController';
import { CityService } from '../services/CityService';
import { DistrictService } from '../services/DistrictService';
import { SubDistrictService } from '../services/SubDistrictService';

const cityService = new CityService();
const districtService = new DistrictService();
const subDistrictService = new SubDistrictService();

const cityController = new CityController(cityService);
const districtController = new DistrictController(districtService, cityService);
const subDistrictController = new SubDistrictController(
  subDistrictService,
  districtService,
  cityService
);

const router = Router();

router.get('/', (req, res) => cityController.getAllCities(req, res));
router.get('/:cityId', (req, res) => cityController.getOneCity(req, res));
router.post('/', (req, res) => cityController.createCity(req, res));
router.put('/:cityId', (req, res) => cityController.updateCity(req, res));
router.delete('/:cityId', (req, res) => cityController.deleteCity(req, res));
router.get('/:cityId/audit-trail', (req, res) => cityController.getAuditTrails(req, res));

router.get('/:cityId/district', (req, res) => districtController.getAllDistrictsByCity(req, res));
router.get('/:cityId/district/:districtId/sub-district', (req, res) =>
  subDistrictController.getAllSubDistrictsByDistrict(req, res)
);

export default router;
