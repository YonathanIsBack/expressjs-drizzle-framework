import { Router } from 'express';
import { OpenApiController } from '../../../controllers/open-api/OpenApiController';
import { ItemService } from '../../../services/ItemService';

const itemService = new ItemService();
const openApiController = new OpenApiController(itemService);

const router = Router();

router.get('/items', (req, res) => openApiController.getItems(req, res));
router.get('/items/:itemId', (req, res) => openApiController.getItemById(req, res));

export default router;
