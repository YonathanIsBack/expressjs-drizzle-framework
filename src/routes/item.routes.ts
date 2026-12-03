import { Router } from 'express';
import multer from 'multer';
import { ItemController } from '../controllers/ItemController';
import { ItemImageController } from '../controllers/ItemImageController';
import { ItemService } from '../services/ItemService';

const itemService = new ItemService();
const itemController = new ItemController(itemService);
const itemImageController = new ItemImageController(itemService);

const upload = multer({ storage: multer.memoryStorage() });

const router = Router();

router.get('/', (req, res) => itemController.getAllItems(req, res));
router.get('/:itemId', (req, res) => itemController.getOneItem(req, res));
router.post('/', (req, res) => itemController.createItem(req, res));
router.put('/:itemId', (req, res) => itemController.updateItem(req, res));
router.delete('/:itemId', (req, res) => itemController.deleteItem(req, res));

router.get('/:itemId/image', (req, res) => itemImageController.getItemImages(req, res));
router.post('/:itemId/image', upload.array('images', 10), (req, res) => itemImageController.uploadImages(req, res));
router.get('/:itemId/image/:imageId', (req, res) => itemImageController.getOneImage(req, res));
router.put('/:itemId/image/:imageId', (req, res) => itemImageController.updateThumbnail(req, res));
router.delete('/:itemId/image/:imageId', (req, res) => itemImageController.deleteImage(req, res));

router.get('/:itemId/audit-trail', (req, res) => itemController.getAuditTrails(req, res));

export default router;
