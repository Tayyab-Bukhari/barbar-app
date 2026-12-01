import type { Paisa } from './money';
import type { PhoneNumber } from './phone';

/** Entities shared by more than one feature. */
export type Role = 'customer' | 'reception' | 'staff' | 'owner';
/** Roles the owner can create from the admin portal. Customers sign up themselves. */
export type TeamRole = 'reception' | 'staff';

export interface Session {
  readonly userId: string;
  readonly name: string;
  readonly role: Role;
  readonly mustChangePassword: boolean;
  /** Set when `role` is `customer`. */
  readonly customerId: string | null;
  /** Set when `role` is `staff`. */
  readonly staffId: string | null;
}

export interface TeamMember {
  readonly userId: string;
  readonly name: string;
  readonly email: string;
  readonly role: TeamRole;
  readonly active: boolean;
  readonly invitePending: boolean;
  readonly staffId: string | null;
}

export interface Salon {
  readonly name: string;
  readonly openMinutes: number;
  readonly closeMinutes: number;
  readonly merchantTitle: string;
  readonly jazzCashTill: string;
  readonly easypaisaTill: string;
}

export interface Service {
  readonly id: string;
  readonly name: string;
  readonly price: Paisa;
  readonly durationMinutes: number;
  /** Days after a visit when a reminder is due. `null` means no reminder. */
  readonly reminderAfterDays: number | null;
  readonly active: boolean;
}

export interface StaffMember {
  readonly id: string;
  readonly name: string;
  readonly chair: number;
  readonly commissionPercent: number;
  readonly active: boolean;
}

export interface Customer {
  readonly id: string;
  readonly name: string;
  readonly phone: PhoneNumber;
  readonly note: string;
}

export type BookingSource = 'booking' | 'walk-in';
export type BookingStatus = 'upcoming' | 'in-progress' | 'done' | 'cancelled' | 'no-show';

export interface Booking {
  readonly id: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly staffId: string;
  readonly serviceIds: readonly string[];
  readonly startsAt: Date;
  readonly durationMinutes: number;
  readonly startedAt: Date | null;
  readonly source: BookingSource;
  readonly status: BookingStatus;
  /** Queue token, unique per salon day. */
  readonly token: number;
}

export interface Slot {
  readonly startsAt: Date;
  readonly available: boolean;
}

export interface QueueEntry {
  readonly token: number;
  /** First name and initial only for other customers. */
  readonly displayName: string;
  readonly isMine: boolean;
  readonly staffId: string;
  readonly serviceIds: readonly string[];
  readonly status: 'in-progress' | 'upcoming';
  readonly durationMinutes: number;
  readonly startedAt: Date | null;
}

export type PaymentMethod = 'cash' | 'jazzcash' | 'easypaisa';

export interface BillLine {
  readonly serviceId: string;
  readonly name: string;
  readonly price: Paisa;
}

/** A paid bill. Prices and commission rate are snapshots and never change afterwards. */
export interface Bill {
  readonly id: string;
  readonly bookingId: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly staffId: string;
  readonly source: BookingSource;
  readonly lines: readonly BillLine[];
  readonly total: Paisa;
  readonly method: PaymentMethod;
  /** Wallet transaction ID entered by reception. `null` for cash. */
  readonly transactionId: string | null;
  readonly commissionPercent: number;
  readonly paidAt: Date;
}
