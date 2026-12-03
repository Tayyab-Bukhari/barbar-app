import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import { SalonSettingsScreen, ServicesScreen, TeamScreen } from '@/features/admin';
import {
  ChangePasswordScreen,
  CustomerLoginScreen,
  SignupScreen,
  TeamLoginScreen,
  VerifyOtpScreen,
} from '@/features/auth';
import { BillingScreen } from '@/features/billing';
import { BookingScreen } from '@/features/booking';
import { CommissionScreen, MyEarningsScreen } from '@/features/commission';
import { StaffHistoryScreen } from '@/features/customer-history';
import { CustomersScreen } from '@/features/customers';
import { EarningsScreen } from '@/features/earnings';
import { TodayScreen } from '@/features/front-desk';
import {
  CustomerProfileScreen,
  MoreScreen,
  SettingsScreen,
  StaffProfileScreen,
} from '@/features/profile';
import { QueueScreen } from '@/features/queue';
import { HomeScreen } from '@/features/reminders';
import { StaffDayScreen } from '@/features/staff-day';
import { WalkInScreen } from '@/features/walk-in';
import { strings } from '@/shared/i18n';

import { repositoriesFor, signIn, type Who } from '../fixtures';
import { renderScreen } from '../render';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  usePathname: () => '/admin/team',
  useLocalSearchParams: () => ({ phone: '+923001234567' }),
}));

const press = async (label: string) => fireEvent.press(await screen.findByText(label));
const type = async (label: string, value: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), value);

const SCREENS: [string, ComponentType, Who | undefined, string | RegExp][] = [
  ['login', CustomerLoginScreen, undefined, strings.auth.sendCode],
  ['signup', SignupScreen, undefined, strings.auth.signup],
  ['otp', VerifyOtpScreen, undefined, strings.auth.verify],
  ['team login', TeamLoginScreen, undefined, strings.auth.teamSubtitle],
  ['new password', ChangePasswordScreen, undefined, strings.auth.savePassword],
  ['home with booking', HomeScreen, 'ahmed', strings.home.seeQueue],
  ['home with reminder', HomeScreen, 'bilal', strings.home.oneTap],
  ['booking', BookingScreen, 'bilal', 'Haircut'],
  ['queue', QueueScreen, 'ahmed', '2 log'],
  ['customer profile', CustomerProfileScreen, 'ahmed', 'Rs 500'],
  ['today', TodayScreen, 'reception', 'Ahmed Khan'],
  ['walk-in', WalkInScreen, 'reception', strings.walkIn.add],
  ['billing', BillingScreen, 'reception', 'Usman Tariq'],
  ['more', MoreScreen, 'reception', '000000001'],
  ['staff day', StaffDayScreen, 'raza', strings.staffDay.finish],
  ['staff history', StaffHistoryScreen, 'raza', 'Ahmed Khan'],
  ['staff earnings', MyEarningsScreen, 'raza', '40%'],
  ['staff profile', StaffProfileScreen, 'raza', 'Staff · Chair 1 · 40%'],
  ['earnings', EarningsScreen, 'owner', strings.earnings.byService],
  ['commission', CommissionScreen, 'owner', strings.commission.total],
  ['customers', CustomersScreen, 'owner', 'Nida Baig'],
  ['settings', SettingsScreen, 'owner', strings.profile.adminTeam],
  ['team', TeamScreen, 'owner', 'raza@aapkasalon.pk'],
  ['services', ServicesScreen, 'owner', /Haircut · Rs 500/],
  ['salon settings', SalonSettingsScreen, 'owner', strings.admin.jazzCashTill],
];

describe('every screen renders for its role', () => {
  it.each(SCREENS)('%s', async (_name, Component, who, expected) => {
    await renderScreen(<Component />, await repositoriesFor(who));

    expect((await screen.findAllByText(expected)).length).toBeGreaterThan(0);
  });
});

describe('key journeys', () => {
  it('team login rejects a wrong password', async () => {
    const repositories = await repositoriesFor();
    await renderScreen(<TeamLoginScreen />, repositories);

    await type(strings.auth.email, 'owner@aapkasalon.pk');
    await type(strings.auth.password, 'wrong');
    await press(strings.auth.login);

    expect(await screen.findByText(strings.auth.badCredentials)).toBeOnTheScreen();
    expect(await repositories.auth.currentSession()).toBeNull();
  });

  it('login validates the Pakistani number', async () => {
    await renderScreen(<CustomerLoginScreen />, await repositoriesFor());

    await type(strings.auth.mobile, '12345');
    await press(strings.auth.sendCode);

    expect(await screen.findByText(strings.auth.invalidMobile)).toBeOnTheScreen();
  });

  it('customer books a slot', async () => {
    const repositories = await repositoriesFor('bilal');
    await renderScreen(<BookingScreen />, repositories);

    await press('Haircut');
    await press('Wed');
    await press('11:00 AM');
    // The screen title and the button share this text; the button is last.
    fireEvent.press((await screen.findAllByText(strings.booking.confirm)).at(-1)!);
    await screen.findByText(strings.booking.share);

    expect(await repositories.bookings.listByDay('2026-03-11')).toHaveLength(1);
  });

  it('reception records an Easypaisa payment with its transaction ID', async () => {
    const repositories = await repositoriesFor('reception');
    await renderScreen(<BillingScreen />, repositories);

    await press(strings.payment.easypaisa);
    await type(strings.billing.transactionId, 'ep998877');
    await press(strings.billing.collect('Rs 1,000'));
    await screen.findByText(strings.billing.sendReceipt);

    const bills = await repositories.bills.listBetween('2026-03-10', '2026-03-10');
    expect(bills.at(-1)).toMatchObject({ method: 'easypaisa', transactionId: 'EP998877' });
  });

  it('billing says where to add a till ID that the owner has not saved', async () => {
    const repositories = await repositoriesFor('owner');
    const salon = await repositories.salon.getSalon();
    await repositories.salon.saveSalon({ ...salon, merchantTitle: '', jazzCashTill: '' });
    await repositories.auth.signOut();
    await signIn(repositories, 'reception');
    await renderScreen(<BillingScreen />, repositories);

    await press(strings.payment.jazzcash);

    expect(
      await screen.findByText(strings.billing.noTill(strings.payment.jazzcash)),
    ).toBeOnTheScreen();
    expect(screen.queryByText(strings.billing.till(strings.payment.jazzcash))).toBeNull();
  });

  it('reception adds a new walk-in', async () => {
    await renderScreen(<WalkInScreen />, await repositoriesFor('reception'));

    await type(strings.auth.mobile, '03005550000');
    await type(`${strings.walkIn.newCustomer} · ${strings.walkIn.name}`, 'Rehan');
    await press('Beard');
    await press(strings.walkIn.add);

    expect(await screen.findByText('#19')).toBeOnTheScreen();
  });

  it('owner gives a new reception member access', async () => {
    const repositories = await repositoriesFor('owner');
    await renderScreen(<TeamScreen />, repositories);

    await type(strings.admin.name, 'Hina');
    await type(strings.admin.email, 'hina@aapkasalon.pk');
    await press(strings.roles.reception);
    await press(strings.admin.create);

    expect(await screen.findByText(strings.admin.temporaryHint)).toBeOnTheScreen();
    // Once in the credentials card, once in the member list.
    // The list refreshes a moment after the card appears, so wait for both.
    await waitFor(() => expect(screen.getAllByText('hina@aapkasalon.pk')).toHaveLength(2));
    // The password is case-sensitive, so it must be shown exactly as issued.
    expect(screen.getByText(/Temporary password: Temp1-/)).not.toHaveStyle({
      textTransform: 'uppercase',
    });
  });
});
