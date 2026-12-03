import { z } from 'zod';

import type { BillRepository, BookingRepository, CustomerRepository } from '@/core';

import { attempt, type HttpClient, isAppError } from './http';
import { parse } from './parse';
import { billSchema, bookingSchema, customerSchema, queueEntrySchema, slotSchema } from './schemas';

/** Runs a write, then tells screens to refresh. */
const writer =
  (notify: () => void) =>
  <T>(run: () => Promise<T>) =>
    attempt(async () => {
      const value = await run();
      notify();
      return value;
    });

/** A missing record is `null` for the app, not an error. */
async function orNull<T>(run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (error) {
    if (isAppError(error) && error.code === 'not-found') return null;
    throw error;
  }
}

export function createBookingRepository(http: HttpClient, notify: () => void): BookingRepository {
  const write = writer(notify);

  return {
    async listByDay(day) {
      return parse(
        z.array(bookingSchema),
        await http.request('GET', '/bookings', { query: { day } }),
      );
    },

    async listSlots(day, serviceIds, staffId) {
      if (serviceIds.length === 0) return [];
      const json = await http.request('GET', '/bookings/slots', {
        query: { day, serviceIds: serviceIds.join(','), staffId: staffId ?? undefined },
      });
      return parse(z.array(slotSchema), json);
    },

    async listQueue() {
      return parse(z.array(queueEntrySchema), await http.request('GET', '/queue'));
    },

    create: ({ serviceIds, staffId, startsAt }) =>
      write(async () =>
        parse(
          bookingSchema,
          await http.request('POST', '/bookings', {
            body: { serviceIds, staffId, startsAt: startsAt.toISOString() },
          }),
        ),
      ),

    addWalkIn: (request) =>
      write(async () =>
        parse(bookingSchema, await http.request('POST', '/bookings/walk-in', { body: request })),
      ),

    setStatus: (bookingId, status) =>
      write(async () =>
        parse(
          bookingSchema,
          await http.request('PATCH', `/bookings/${bookingId}/status`, { body: { status } }),
        ),
      ),
  };
}

export function createCustomerRepository(http: HttpClient, notify: () => void): CustomerRepository {
  const write = writer(notify);

  return {
    async list() {
      return parse(z.array(customerSchema), await http.request('GET', '/customers'));
    },

    get: (customerId) =>
      orNull(async () =>
        parse(customerSchema, await http.request('GET', `/customers/${customerId}`)),
      ),

    findByPhone: (phone) =>
      orNull(async () =>
        parse(
          customerSchema,
          await http.request('GET', '/customers/by-phone', { query: { phone } }),
        ),
      ),

    saveNote: (customerId, note) =>
      write(async () => {
        await http.request('PUT', `/customers/${customerId}/note`, { body: { note } });
      }),
  };
}

export function createBillRepository(http: HttpClient, notify: () => void): BillRepository {
  const write = writer(notify);

  return {
    async listBetween(from, to) {
      return parse(
        z.array(billSchema),
        await http.request('GET', '/bills', { query: { from, to } }),
      );
    },

    async listForCustomer(customerId) {
      return parse(
        z.array(billSchema),
        await http.request('GET', `/customers/${customerId}/bills`),
      );
    },

    recordPayment: (request) =>
      write(async () => parse(billSchema, await http.request('POST', '/bills', { body: request }))),
  };
}
