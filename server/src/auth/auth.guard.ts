import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import type { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';

export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
/** Lets a team member with a temporary password reach this route (to change it). */
export const AllowTemporaryPassword = () => SetMetadata('allowTemporary', true);

/**
 * Every route needs a valid token unless it is marked @Public(). A user who must still change a
 * temporary password can reach only routes marked @AllowTemporaryPassword().
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets))
      return true;

    const request = context.switchToHttp().getRequest();
    const [type, token] = String(request.headers.authorization ?? '').split(
      ' ',
    );
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();

    let userId: string;
    try {
      userId = (await this.jwt.verifyAsync<{ sub: string }>(token)).sub;
    } catch {
      throw new UnauthorizedException();
    }
    // Read the user each time, so deactivation and role changes apply at once.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        customer: { select: { id: true } },
        staff: { select: { id: true } },
      },
    });
    if (!user?.active) throw new UnauthorizedException();

    if (
      user.mustChangePassword &&
      !this.reflector.getAllAndOverride<boolean>('allowTemporary', targets)
    ) {
      throw new ForbiddenException('Change your temporary password first');
    }
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', targets);
    if (roles && !roles.includes(user.role)) throw new ForbiddenException();

    const authUser: AuthUser = {
      id: user.id,
      salonId: user.salonId,
      name: user.name,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      customerId: user.customer?.id ?? null,
      staffId: user.staff?.id ?? null,
    };
    request.user = authUser;
    return true;
  }
}
