import {
  isEmail,
  isPersonName,
  normaliseEmail,
  ok,
  type SalonRepository,
  type TeamMember,
  type TeamRepository,
} from '@/core';

import {
  conflict,
  denied,
  allowed,
  invalid,
  type MockContext,
  missing,
  requireRole,
} from './context';

const validPercent = (percent: number) =>
  Number.isFinite(percent) && percent >= 0 && percent <= 100;

export function createTeamRepository(ctx: MockContext): TeamRepository {
  let issued = 0;
  // The real backend sends an invitation link instead of showing a password.
  const temporaryPassword = () => `Temp${(issued += 1)}-${ctx.now().getTime().toString(36)}`;

  const findMember = (userId: string) =>
    ctx.data.accounts.find(
      (a) => a.userId === userId && (a.role === 'staff' || a.role === 'reception'),
    );

  const setStaffActive = (staffId: string, active: boolean) => {
    ctx.data.staff = ctx.data.staff.map((s) => (s.id === staffId ? { ...s, active } : s));
  };

  return {
    async list() {
      requireRole(ctx, 'owner');
      return ctx.data.accounts.flatMap<TeamMember>((a) =>
        a.role === 'staff' || a.role === 'reception'
          ? [
              {
                userId: a.userId,
                name: a.name,
                email: a.email ?? '',
                role: a.role,
                active: a.active,
                invitePending: a.mustChangePassword,
                staffId: a.staffId,
              },
            ]
          : [],
      );
    },

    async invite(input) {
      if (!allowed(ctx, 'owner')) return denied();
      const email = normaliseEmail(input.email);
      if (!isPersonName(input.name)) return invalid('Name is too short');
      if (!isEmail(email)) return invalid('Invalid email');
      if (ctx.data.accounts.some((a) => a.email === email)) return conflict('Email already used');

      let staffId: string | null = null;
      if (input.role === 'staff') {
        if (!validPercent(input.commissionPercent)) return invalid('Commission must be 0-100');
        if (!Number.isInteger(input.chair) || input.chair < 1) return invalid('Invalid chair');
        if (ctx.data.staff.some((s) => s.active && s.chair === input.chair)) {
          return conflict('Chair already taken');
        }
        staffId = ctx.nextId('st');
        ctx.data.staff.push({
          id: staffId,
          name: input.name.trim(),
          chair: input.chair,
          commissionPercent: input.commissionPercent,
          active: true,
        });
      }

      const password = temporaryPassword();
      ctx.data.accounts.push({
        userId: ctx.nextId('u'),
        name: input.name.trim(),
        role: input.role,
        email,
        phone: null,
        password,
        mustChangePassword: true,
        active: true,
        customerId: null,
        staffId,
      });
      ctx.emit();
      return ok({ temporaryPassword: password });
    },

    async setActive(userId, active) {
      if (!allowed(ctx, 'owner')) return denied();
      const member = findMember(userId);
      if (!member) return missing('Team member not found');
      member.active = active;
      if (member.staffId) setStaffActive(member.staffId, active);
      ctx.emit();
      return ok(undefined);
    },

    async resetPassword(userId) {
      if (!allowed(ctx, 'owner')) return denied();
      const member = findMember(userId);
      if (!member) return missing('Team member not found');
      member.password = temporaryPassword();
      member.mustChangePassword = true;
      ctx.emit();
      return ok({ temporaryPassword: member.password });
    },

    async setCommission(staffId, percent) {
      if (!allowed(ctx, 'owner')) return denied();
      if (!validPercent(percent)) return invalid('Commission must be 0-100');
      if (!ctx.data.staff.some((s) => s.id === staffId)) return missing('Stylist not found');
      ctx.data.staff = ctx.data.staff.map((s) =>
        s.id === staffId ? { ...s, commissionPercent: percent } : s,
      );
      ctx.emit();
      return ok(undefined);
    },
  };
}

export function createSalonRepository(ctx: MockContext): SalonRepository {
  return {
    async getSalon() {
      return ctx.data.salon;
    },

    async saveSalon(salon) {
      if (!allowed(ctx, 'owner')) return denied();
      if (!isPersonName(salon.name)) return invalid('Salon name is too short');
      const { openMinutes, closeMinutes } = salon;
      if (!(openMinutes >= 0 && closeMinutes <= 1440 && openMinutes < closeMinutes)) {
        return invalid('Opening time must be before closing time');
      }
      ctx.data.salon = salon;
      ctx.emit();
      return ok(undefined);
    },

    async listServices() {
      return [...ctx.data.services];
    },

    async saveService(input) {
      if (!allowed(ctx, 'owner')) return denied();
      if (!isPersonName(input.name)) return invalid('Service name is too short');
      if (input.price <= 0 || !(input.durationMinutes > 0)) {
        return invalid('Price and duration must be above zero');
      }
      const id = input.id ?? ctx.nextId('s');
      const service = { ...input, id, name: input.name.trim() };
      const index = ctx.data.services.findIndex((s) => s.id === id);
      if (index >= 0) ctx.data.services[index] = service;
      else ctx.data.services.push(service);
      ctx.emit();
      return ok(undefined);
    },

    async listStaff() {
      return [...ctx.data.staff];
    },
  };
}
