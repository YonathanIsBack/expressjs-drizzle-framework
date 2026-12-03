import { Router } from 'express';
import { CategoryController } from '../controllers/CategoryController';
import { CategoryService } from '../services/CategoryService';

const categoryService = new CategoryService();
const categoryController = new CategoryController(categoryService);

const router = Router();

router.get('/', (req, res) => categoryController.getAllCategories(req, res));
router.get('/:categoryId', (req, res) => categoryController.getOneCategory(req, res));
router.post('/', (req, res) => categoryController.createCategory(req, res));
router.put('/:categoryId', (req, res) => categoryController.updateCategory(req, res));
router.delete('/:categoryId', (req, res) => categoryController.deleteCategory(req, res));
router.get('/:categoryId/audit-trail', (req, res) => categoryController.getAuditTrails(req, res));

export default router;
