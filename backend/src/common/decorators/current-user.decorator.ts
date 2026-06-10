import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../enums';

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  referrerId: string | null;
}

/** Injects the JWT payload of the authenticated user into a handler parameter. */
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser => {
  const request = context.switchToHttp().getRequest();
  return request.user as AuthUser;
});
