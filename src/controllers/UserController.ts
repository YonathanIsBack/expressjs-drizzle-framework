import { Request, Response } from 'express';
import EntityAlreadyExistException from '../exception/EntityAlreadyExistException';
import EntityNotFoundException from '../exception/EntityNotFoundException';
import FieldRequiredException from '../exception/FieldRequiredException';
import SessionTokenNotValidException from '../exception/SessionTokenNotValidException';
import { createdWithBody, okWithBody } from '../responseBuilder';
import { UserService } from '../services/UserService';
import { validateRequiredField } from '../utils/validations';
import { BaseController } from './BaseController';

export class UserController extends BaseController {
  constructor(private userService: UserService) {
    super(userService, 'User');
  }

  async getAllUsers(req: Request, res: Response) {
    const { data, pagination } = await this.userService.getAll(this.extractPagination(req));

    const users = data.map(({ password, ...rest }: any) => rest);

    const response = okWithBody({ users, pagination });
    res.json(response);
  }

  async getOneUser(req: Request, res: Response) {
    const { userId } = req.params;

    validateRequiredField('userId', userId);

    const user = await this.userService.getOneById(Number(userId));
    if (!user) {
      throw new EntityNotFoundException('User');
    }

    const { password, ...userWithoutPassword } = user as any;

    const response = okWithBody({ user: userWithoutPassword });
    res.json(response);
  }

  async createUser(req: Request, res: Response) {
    const { displayName, username, email, password } = req.body;

    if (!displayName || displayName.trim() === '') {
      throw new FieldRequiredException('displayName');
    }

    if (!username || username.trim() === '') {
      throw new FieldRequiredException('username');
    }

    if (!password || password.trim() === '') {
      throw new FieldRequiredException('password');
    }

    const existingUser = await this.userService.getByUsername(username);
    if (existingUser) {
      throw new EntityAlreadyExistException('User', username);
    }

    const user = await this.userService.create({
      displayName,
      username,
      email: this.sanitizeEmail(email),
      password,
    });

    const { password: _, ...userWithoutPassword } = user as any;

    const response = createdWithBody({ user: userWithoutPassword });
    res.json(response);
  }

  async login(req: Request, res: Response) {
    const { username, password } = req.body;

    if (!username || username.trim() === '') {
      throw new FieldRequiredException('username');
    }

    if (!password || password.trim() === '') {
      throw new FieldRequiredException('password');
    }

    const result = await this.userService.authenticate(username, password);
    const response = okWithBody(result);
    res.json(response);
  }

  async authenticate(req: Request, res: Response) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new SessionTokenNotValidException();
    }

    const token = authHeader.split(' ')[1];
    const userData = this.userService.validateToken(token);
    const response = okWithBody(userData);
    res.json(response);
  }

  private sanitizeEmail(email?: string): string | undefined {
    if (email == null) {
      return undefined;
    }

    const sanitized = email.trim().replace(/[<>'"`;]/g, '');

    return sanitized === '' ? undefined : sanitized;
  }
}
