import type { Service } from '../entities';
import { type Paisa, sum } from '../money';

/** Services for the given ids, in order. Unknown ids are skipped. */
export const pickServices = (services: readonly Service[], ids: readonly string[]): Service[] =>
  ids.flatMap((id) => services.find((service) => service.id === id) ?? []);

export const totalPrice = (services: readonly Service[]): Paisa =>
  sum(services.map((service) => service.price));

export const totalDuration = (services: readonly Service[]): number =>
  services.reduce((minutes, service) => minutes + service.durationMinutes, 0);

export const serviceNames = (services: readonly Service[], ids: readonly string[]): string =>
  pickServices(services, ids)
    .map((service) => service.name)
    .join(' + ');
