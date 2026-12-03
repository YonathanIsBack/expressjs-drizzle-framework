import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { UserService } from '../services/UserService';

const userService = new UserService();
const userController = new UserController(userService);

const router = Router();

router.get('/', (req, res) => userController.getAllUsers(req, res));
router.get('/:userId', (req, res) => userController.getOneUser(req, res));
router.post('/', (req, res) => userController.createUser(req, res));
router.post('/authenticate', (req, res) => userController.authenticate(req, res));

export default router;
