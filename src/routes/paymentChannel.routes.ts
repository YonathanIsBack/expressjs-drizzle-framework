import { Router } from 'express';
import { PaymentChannelController } from '../controllers/PaymentChannelController';
import { PaymentChannelService } from '../services/PaymentChannelService';

const paymentChannelService = new PaymentChannelService();
const paymentChannelController = new PaymentChannelController(paymentChannelService);

const router = Router();

router.get('/', (req, res) => paymentChannelController.getAllPaymentChannels(req, res));
router.get('/:paymentChannelId', (req, res) => paymentChannelController.getOnePaymentChannel(req, res));
router.post('/', (req, res) => paymentChannelController.createPaymentChannel(req, res));
router.put('/:paymentChannelId', (req, res) => paymentChannelController.updatePaymentChannel(req, res));
router.delete('/:paymentChannelId', (req, res) => paymentChannelController.deletePaymentChannel(req, res));
router.get('/:paymentChannelId/audit-trail', (req, res) => paymentChannelController.getAuditTrails(req, res));

export default router;
