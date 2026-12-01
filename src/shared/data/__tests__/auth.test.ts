import { MINUTE_MS } from '@/core';
import { DEMO_OTP, DEMO_PASSWORD } from '@/shared/config/demo';
import { NOW, phone, repositoriesFor, signIn } from '@/test/fixtures';

const NEW = phone('03009998877');

describe('public sign-up and login', () => {
  it('creates only a customer, after the code is verified', async () => {
    const { auth, subscribe } = await repositoriesFor();
    const listener = jest.fn();
    const stop = subscribe(listener);

    await auth.signUpCustomer({ name: 'Zain Ali', phone: NEW });
    expect(await auth.currentSession()).toBeNull();

    const result = await auth.verifyOtp(NEW, DEMO_OTP);
    expect(result.ok && result.value.role).toBe('customer');
    expect(listener).toHaveBeenCalled();
    stop();
  });

  it('does not create an account from a login code', async () => {
    const { auth } = await repositoriesFor();
    await auth.requestOtp(NEW);

    const result = await auth.verifyOtp(NEW, DEMO_OTP);
    expect(!result.ok && result.error.code).toBe('not-found');
  });

  it('locks a code after five wrong attempts', async () => {
    const { auth } = await repositoriesFor();
    await auth.requestOtp(phone('03001234567'));
    for (let i = 0; i < 5; i += 1) await auth.verifyOtp(phone('03001234567'), '000000');

    expect((await auth.verifyOtp(phone('03001234567'), DEMO_OTP)).ok).toBe(false);
  });

  it('expires a code after five minutes', async () => {
    let time = NOW;
    const { auth } = await repositoriesFor(undefined, () => time);
    await auth.requestOtp(phone('03001234567'));
    time = new Date(NOW.getTime() + 6 * MINUTE_MS);

    expect((await auth.verifyOtp(phone('03001234567'), DEMO_OTP)).ok).toBe(false);
  });

  it('rejects a one-letter name', async () => {
    const { auth } = await repositoriesFor();

    expect((await auth.signUpCustomer({ name: 'Z', phone: NEW })).ok).toBe(false);
  });
});

describe('team login', () => {
  it('takes the role from the account', async () => {
    const repositories = await repositoriesFor();
    const result = await signIn(repositories, 'reception');

    expect(result.ok && result.value.role).toBe('reception');
    await repositories.auth.signOut();
    expect(await repositories.auth.currentSession()).toBeNull();
  });

  it('gives the same answer for an unknown email and a wrong password', async () => {
    const { auth } = await repositoriesFor();
    const unknown = await auth.signInTeam('nobody@aapkasalon.pk', DEMO_PASSWORD);
    const wrong = await auth.signInTeam('owner@aapkasalon.pk', 'wrong');

    expect(unknown).toEqual(wrong);
  });

  it('locks an email after five failures', async () => {
    const { auth } = await repositoriesFor();
    for (let i = 0; i < 5; i += 1) await auth.signInTeam('owner@aapkasalon.pk', 'wrong');

    const result = await auth.signInTeam('owner@aapkasalon.pk', DEMO_PASSWORD);
    expect(!result.ok && result.error.code).toBe('conflict');
  });
});

describe('admin portal', () => {
  const invite = {
    name: 'Kashif',
    email: 'Kashif@AapkaSalon.pk',
    role: 'staff' as const,
    chair: 5,
    commissionPercent: 35,
  };

  it.each(['ahmed', 'reception', 'raza'] as const)('is closed to %s', async (who) => {
    const { team, salon } = await repositoriesFor(who);

    expect((await team.invite(invite)).ok).toBe(false);
    expect((await salon.saveSalon(await salon.getSalon())).ok).toBe(false);
    await expect(team.list()).rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('invites a member who must change the temporary password before doing anything', async () => {
    const repositories = await repositoriesFor('owner');
    const { auth, team, bookings } = repositories;
    const invited = await team.invite(invite);
    if (!invited.ok) throw new Error(invited.error.message);
    await auth.signOut();

    const first = await auth.signInTeam('kashif@aapkasalon.pk', invited.value.temporaryPassword);
    expect(first.ok && first.value.mustChangePassword).toBe(true);
    await expect(bookings.listQueue()).rejects.toMatchObject({ code: 'unauthorized' });

    expect((await auth.changePassword('short')).ok).toBe(false);
    expect((await auth.changePassword(invited.value.temporaryPassword)).ok).toBe(false);
    expect((await auth.changePassword('Better123')).ok).toBe(true);
    await expect(bookings.listQueue()).resolves.toBeDefined();
  });

  it('refuses duplicate emails, taken chairs and bad commission', async () => {
    const { team } = await repositoriesFor('owner');

    for (const patch of [
      { email: 'raza@aapkasalon.pk' },
      { chair: 1 },
      { commissionPercent: 140 },
      { email: 'bad' },
      { name: '' },
    ]) {
      expect((await team.invite({ ...invite, ...patch })).ok).toBe(false);
    }
  });

  it('ends access immediately on deactivation', async () => {
    const repositories = await repositoriesFor('owner');
    const { auth, team, salon } = repositories;
    const member = (await team.list()).find((m) => m.email === 'raza@aapkasalon.pk')!;

    await team.setActive(member.userId, false);
    expect((await salon.listStaff()).find((s) => s.id === member.staffId)?.active).toBe(false);
    await auth.signOut();
    expect((await signIn(repositories, 'raza')).ok).toBe(false);
  });

  it('manages passwords, commission, services and settings', async () => {
    const { team, salon } = await repositoriesFor('owner');
    const member = (await team.list())[0]!;
    const haircut = (await salon.listServices())[0]!;
    const settings = await salon.getSalon();

    expect((await team.resetPassword(member.userId)).ok).toBe(true);
    expect((await team.setCommission('st-raza', 45)).ok).toBe(true);
    expect((await team.setCommission('st-raza', -1)).ok).toBe(false);
    expect((await team.setCommission('none', 10)).ok).toBe(false);
    expect((await team.setActive('u-owner', false)).ok).toBe(false);
    expect((await salon.saveService({ ...haircut, id: null, name: 'Shave' })).ok).toBe(true);
    expect((await salon.saveService({ ...haircut, price: 0 as never })).ok).toBe(false);
    expect((await salon.saveSalon({ ...settings, openMinutes: 1400 })).ok).toBe(false);
    expect((await salon.saveSalon({ ...settings, name: 'New Name' })).ok).toBe(true);
  });
});
