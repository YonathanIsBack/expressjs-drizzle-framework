import { Router } from 'express';
import { DistrictController } from '../controllers/DistrictController';
import { CityService } from '../services/CityService';
import { DistrictService } from '../services/DistrictService';

const cityService = new CityService();
const districtService = new DistrictService();
const districtController = new DistrictController(districtService, cityService);

const router = Router();

router.get('/', (req, res) => districtController.getAllDistricts(req, res));
router.get('/:districtId', (req, res) => districtController.getOneDistrict(req, res));
router.post('/', (req, res) => districtController.createDistrict(req, res));
router.put('/:districtId', (req, res) => districtController.updateDistrict(req, res));
router.delete('/:districtId', (req, res) => districtController.deleteDistrict(req, res));
router.get('/:districtId/audit-trail', (req, res) => districtController.getAuditTrails(req, res));

export default router;
