import type { Result } from '../result/result';
import type {
  Bill,
  Booking,
  BookingStatus,
  Customer,
  PaymentMethod,
  QueueEntry,
  Salon,
  Service,
  Session,
  Slot,
  StaffMember,
  TeamMember,
  TeamRole,
} from './entities';
import type { PhoneNumber } from './phone';
import type { DayKey } from './salon-time';

/**
 * Contracts between the app and its backend. Reads reject with an `AppError`;
 * writes return a `Result`. Implementations must enforce the signed-in user's role.
 */
export interface AuthRepository {
  currentSession(): Promise<Session | null>;
  requestOtp(phone: PhoneNumber): Promise<Result<void>>;
  /** Public sign-up. Always creates a customer, and only after the OTP is verified. */
  signUpCustomer(input: { name: string; phone: PhoneNumber }): Promise<Result<void>>;
  verifyOtp(phone: PhoneNumber, code: string): Promise<Result<Session>>;
  /** Team sign-in with an email the owner added in the admin portal. */
  signInTeam(email: string, password: string): Promise<Result<Session>>;
  changePassword(newPassword: string): Promise<Result<Session>>;
  signOut(): Promise<void>;
}

export interface TeamInvite {
  readonly name: string;
  readonly email: string;
  readonly role: TeamRole;
  /** Used for `staff` only. */
  readonly chair: number;
  readonly commissionPercent: number;
}

export interface TeamRepository {
  list(): Promise<readonly TeamMember[]>;
  invite(input: TeamInvite): Promise<Result<{ temporaryPassword: string }>>;
  setActive(userId: string, active: boolean): Promise<Result<void>>;
  resetPassword(userId: string): Promise<Result<{ temporaryPassword: string }>>;
  setCommission(staffId: string, percent: number): Promise<Result<void>>;
}

export type ServiceInput = Omit<Service, 'id'> & { readonly id: string | null };

export interface SalonRepository {
  getSalon(): Promise<Salon>;
  saveSalon(salon: Salon): Promise<Result<void>>;
  listServices(): Promise<readonly Service[]>;
  saveService(input: ServiceInput): Promise<Result<void>>;
  listStaff(): Promise<readonly StaffMember[]>;
}

export interface BookingRequest {
  readonly serviceIds: readonly string[];
  /** `null` means any stylist. */
  readonly staffId: string | null;
  readonly startsAt: Date;
}

export interface WalkInRequest {
  readonly phone: PhoneNumber;
  readonly name: string;
  readonly serviceIds: readonly string[];
  readonly staffId: string;
}

export interface BookingRepository {
  /** Customers and staff receive only their own bookings. */
  listByDay(day: DayKey): Promise<readonly Booking[]>;
  listSlots(day: DayKey, serviceIds: readonly string[], staffId: string | null): Promise<Slot[]>;
  listQueue(): Promise<readonly QueueEntry[]>;
  create(request: BookingRequest): Promise<Result<Booking>>;
  addWalkIn(request: WalkInRequest): Promise<Result<Booking>>;
  setStatus(bookingId: string, status: BookingStatus): Promise<Result<Booking>>;
}

export interface CustomerRepository {
  list(): Promise<readonly Customer[]>;
  get(customerId: string): Promise<Customer | null>;
  findByPhone(phone: PhoneNumber): Promise<Customer | null>;
  saveNote(customerId: string, note: string): Promise<Result<void>>;
}

export interface PaymentRequest {
  readonly bookingId: string;
  readonly extraServiceIds: readonly string[];
  readonly method: PaymentMethod;
  readonly transactionId: string | null;
}

export interface BillRepository {
  /** Inclusive range. Staff receive only their own bills. */
  listBetween(from: DayKey, to: DayKey): Promise<readonly Bill[]>;
  /** Newest first. */
  listForCustomer(customerId: string): Promise<readonly Bill[]>;
  recordPayment(request: PaymentRequest): Promise<Result<Bill>>;
}

export interface Repositories {
  readonly auth: AuthRepository;
  readonly team: TeamRepository;
  readonly salon: SalonRepository;
  readonly bookings: BookingRepository;
  readonly customers: CustomerRepository;
  readonly bills: BillRepository;
  /** Notifies when data changes, so screens can refresh. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
}
