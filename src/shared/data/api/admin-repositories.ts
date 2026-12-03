import { z } from 'zod';

import type { SalonRepository, TeamRepository } from '@/core';

import { attempt, type HttpClient } from './http';
import { parse } from './parse';
import {
  salonSchema,
  serviceSchema,
  staffSchema,
  teamMemberSchema,
  temporaryPasswordSchema,
} from './schemas';

export function createTeamRepository(http: HttpClient, notify: () => void): TeamRepository {
  /** Runs a write, then tells screens to refresh. */
  const write = <T>(run: () => Promise<T>) =>
    attempt(async () => {
      const value = await run();
      notify();
      return value;
    });

  return {
    async list() {
      return parse(z.array(teamMemberSchema), await http.request('GET', '/team'));
    },

    invite: (input) =>
      write(async () =>
        parse(temporaryPasswordSchema, await http.request('POST', '/team', { body: input })),
      ),

    setActive: (userId, active) =>
      write(async () => {
        await http.request('PATCH', `/team/${userId}`, { body: { active } });
      }),

    resetPassword: (userId) =>
      write(async () =>
        parse(
          temporaryPasswordSchema,
          await http.request('POST', `/team/${userId}/reset-password`),
        ),
      ),

    setCommission: (staffId, percent) =>
      write(async () => {
        await http.request('PUT', `/team/staff/${staffId}/commission`, { body: { percent } });
      }),
  };
}

export function createSalonRepository(http: HttpClient, notify: () => void): SalonRepository {
  const write = <T>(run: () => Promise<T>) =>
    attempt(async () => {
      const value = await run();
      notify();
      return value;
    });

  return {
    async getSalon() {
      return parse(salonSchema, await http.request('GET', '/salon'));
    },

    saveSalon: (salon) =>
      write(async () => {
        await http.request('PUT', '/salon', { body: salon });
      }),

    async listServices() {
      return parse(z.array(serviceSchema), await http.request('GET', '/services'));
    },

    saveService: ({ id, ...fields }) =>
      write(async () => {
        const body = { ...fields, price: Number(fields.price) };
        if (id === null) await http.request('POST', '/services', { body });
        else await http.request('PUT', `/services/${id}`, { body });
      }),

    async listStaff() {
      return parse(z.array(staffSchema), await http.request('GET', '/staff'));
    },
  };
}
