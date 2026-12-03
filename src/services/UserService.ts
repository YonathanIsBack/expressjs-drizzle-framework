import { sql } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../configurations/DatabaseConnection';
import { User } from '../models/User';
import FailedLoginException from '../exception/FailedLoginException';
import SessionTokenNotValidException from '../exception/SessionTokenNotValidException';
import { BaseService, PaginationOptions } from './BaseService';

export class UserService extends BaseService {
  constructor() {
    super(User);
  }

  async getAll(options: PaginationOptions = {}) {
    return await this.findAllPaginated<any>(options);
  }

  async create(
    data: {
      displayName: string;
      username: string;
      email?: string;
      password: string;
    },
    transaction?: any
  ) {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    return await this.save(
      {
        displayName: data.displayName,
        username: data.username,
        email: data.email,
        password: hashedPassword,
        isActive: 1,
      },
      transaction
    );
  }

  async getByUsername(username: string) {
    const [result] = await db
      .select()
      .from(User)
      .where(sql`${User.username} = ${username}`)
      .limit(1);

    return result;
  }

  async authenticate(username: string, plainPassword: string): Promise<{ token: string, username: string, displayName: string }> {
    const user = await this.getByUsername(username);

    if (!user || user.isActive !== 1) {
      throw new FailedLoginException();
    }

    const isPasswordValid = await bcrypt.compare(plainPassword, user.password);
    if (!isPasswordValid) {
      throw new FailedLoginException();
    }

    await db
      .update(User)
      .set({ lastLogin: sql`now()` })
      .where(sql`${User.id} = ${user.id}`);

    const token = jwt.sign(
      { id: user.id, username: user.username, displayName: user.displayName },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: '24h' }
    );

    return { token, username: user.username, displayName: user.displayName };
  }

  validateToken(token: string): { id: number; username: string; displayName: string } {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret') as { id: number; username: string; displayName: string };
      return { id: decoded.id, username: decoded.username, displayName: decoded.displayName };
    } catch {
      throw new SessionTokenNotValidException();
    }
  }
}
