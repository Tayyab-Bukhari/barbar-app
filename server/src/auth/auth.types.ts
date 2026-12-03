import type { Role } from '../generated/prisma/enums.js';

/** The signed-in user, attached to each request by `AuthGuard`. Also the session sent to the app. */
export interface AuthUser {
  id: string;
  salonId: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
  /** Set when `role` is `customer`. */
  customerId: string | null;
  /** Set when `role` is `staff`. */
  staffId: string | null;
}

/** Session as the app sees it. */
export interface SessionDto {
  userId: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
  customerId: string | null;
  staffId: string | null;
}

export const toSession = (user: AuthUser): SessionDto => ({
  userId: user.id,
  name: user.name,
  role: user.role,
  mustChangePassword: user.mustChangePassword,
  customerId: user.customerId,
  staffId: user.staffId,
});
