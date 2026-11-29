import bcrypt from 'bcrypt';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../common/errors/AppError.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';
import type { TokenService } from './token.service.js';

const SALT_ROUNDS = 12;
// hash وهمي بنقارن بيه لما الإيميل مش موجود، عشان وقت الرد يبقى متقارب
const DUMMY_HASH = bcrypt.hashSync('dummy-password', SALT_ROUNDS);

const publicUser = { id: true, email: true, name: true, createdAt: true } as const;

export class AuthService {
  constructor(
    private readonly db: PrismaClient,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput) {
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    try {
      const user = await this.db.user.create({
        data: { name: input.name, email: input.email, passwordHash },
        select: publicUser,
      });
      return { user, accessToken: this.tokens.signAccess(user.id) };
    } catch (err: any) {
      // P2002 = unique constraint (الإيميل متكرر)
      if (err?.code === 'P2002') throw new AppError(409, 'Email already in use');
      throw err;
    }
  }

  async login(input: LoginInput) {
    const user = await this.db.user.findUnique({ where: { email: input.email } });

    const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw new AppError(401, 'Invalid email or password');

    return {
      user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
      accessToken: this.tokens.signAccess(user.id),
    };
  }

  async me(userId: string) {
    const user = await this.db.user.findUnique({ where: { id: userId }, select: publicUser });
    if (!user) throw new AppError(401, 'User no longer exists');
    return user;
  }
}