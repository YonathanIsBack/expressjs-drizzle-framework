import { Router } from 'express';
import { CustomerController } from '../controllers/CustomerController';
import { CityService } from '../services/CityService';
import { CustomerService } from '../services/CustomerService';
import { DistrictService } from '../services/DistrictService';
import { SubDistrictService } from '../services/SubDistrictService';

const customerService = new CustomerService();
const cityService = new CityService();
const districtService = new DistrictService();
const subDistrictService = new SubDistrictService();
const customerController = new CustomerController(
  customerService,
  cityService,
  districtService,
  subDistrictService
);

const router = Router();

router.get('/', (req, res) => customerController.getAllCustomers(req, res));
router.get('/:customerId', (req, res) => customerController.getOneCustomer(req, res));
router.post('/', (req, res) => customerController.createCustomer(req, res));
router.put('/:customerId', (req, res) => customerController.updateCustomer(req, res));
router.delete('/:customerId', (req, res) => customerController.deleteCustomer(req, res));
router.get('/:customerId/audit-trail', (req, res) => customerController.getAuditTrails(req, res));

export default router;
