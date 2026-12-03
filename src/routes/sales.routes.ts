import { Router } from 'express';
import { SalesController } from '../controllers/SalesController';
import { SalesItemController } from '../controllers/SalesItemController';
import { SalesPaymentController } from '../controllers/SalesPaymentController';
import { SalesService } from '../services/SalesService';
import { SalesItemService } from '../services/SalesItemService';
import { ItemService } from '../services/ItemService';
import { PaymentChannelService } from '../services/PaymentChannelService';
import { SalesPaymentService } from '../services/SalesPaymentService';
import { CustomerService } from '../services/CustomerService';

const itemService = new ItemService();
const salesItemService = new SalesItemService();
const paymentChannelService = new PaymentChannelService();
const salesPaymentService = new SalesPaymentService();
const customerService = new CustomerService();
const salesService = new SalesService(
  salesItemService,
  itemService,
  paymentChannelService,
  salesPaymentService,
  customerService
);
const salesController = new SalesController(salesService, salesItemService);
const salesItemController = new SalesItemController(salesItemService, salesService, itemService);
const salesPaymentController = new SalesPaymentController(salesPaymentService, salesService);

const router = Router();

router.get('/', (req, res) => salesController.getAllSales(req, res));
router.get('/:salesId', (req, res) => salesController.getOneSales(req, res));
router.post('/', (req, res) => salesController.createSales(req, res));
router.put('/:salesId', (req, res) => salesController.updateSales(req, res));
router.delete('/:salesId', (req, res) => salesController.deleteSales(req, res));
router.get('/:salesId/operation', (req, res) => salesController.getOperations(req, res));
router.post('/:salesId/operation', (req, res) => salesController.operation(req, res));

router.get('/:salesId/item', (req, res) => salesItemController.getSalesItems(req, res));
router.get('/:salesId/item/:salesItemId', (req, res) => salesItemController.getOneSalesItem(req, res));
router.post('/:salesId/item', (req, res) => salesItemController.createSalesItem(req, res));
router.put('/:salesId/item/:salesItemId', (req, res) => salesItemController.updateSalesItem(req, res));
router.delete('/:salesId/item/:salesItemId', (req, res) => salesItemController.deleteSalesItem(req, res));

router.get('/:salesId/audit-trail', (req, res) => salesController.getAuditTrails(req, res));

router.get('/:salesId/sales-payment', (req, res) => salesPaymentController.getSalesPayments(req, res));
router.get('/:salesId/sales-payment/:salesPaymentId', (req, res) => salesPaymentController.getOneSalesPayment(req, res));
router.post('/:salesId/sales-payment', (req, res) => salesPaymentController.createSalesPayment(req, res));
router.put('/:salesId/sales-payment/:salesPaymentId', (req, res) => salesPaymentController.updateSalesPayment(req, res));
router.delete('/:salesId/sales-payment/:salesPaymentId', (req, res) => salesPaymentController.deleteSalesPayment(req, res));
router.get('/:salesId/sales-payment/:salesPaymentId/audit-trail', (req, res) => salesPaymentController.getAuditTrails(req, res));

export default router;
