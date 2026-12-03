import { Router } from 'express';
import { SubDistrictController } from '../controllers/SubDistrictController';
import { CityService } from '../services/CityService';
import { DistrictService } from '../services/DistrictService';
import { SubDistrictService } from '../services/SubDistrictService';

const cityService = new CityService();
const districtService = new DistrictService();
const subDistrictService = new SubDistrictService();
const subDistrictController = new SubDistrictController(
  subDistrictService,
  districtService,
  cityService
);

const router = Router();

router.get('/', (req, res) => subDistrictController.getAllSubDistricts(req, res));
router.get('/:subDistrictId', (req, res) => subDistrictController.getOneSubDistrict(req, res));
router.post('/', (req, res) => subDistrictController.createSubDistrict(req, res));
router.put('/:subDistrictId', (req, res) => subDistrictController.updateSubDistrict(req, res));
router.delete('/:subDistrictId', (req, res) => subDistrictController.deleteSubDistrict(req, res));
router.get('/:subDistrictId/audit-trail', (req, res) => subDistrictController.getAuditTrails(req, res));

export default router;
