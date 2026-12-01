import { Linking } from 'react-native';

import { type PhoneNumber, toWhatsAppNumber } from '@/core';

export const whatsAppUrl = (message: string, phone: PhoneNumber | null = null): string =>
  `https://wa.me/${phone ? toWhatsAppNumber(phone) : ''}?text=${encodeURIComponent(message)}`;

/** Opens WhatsApp with a prepared message; the user presses send. */
export const shareOnWhatsApp = (message: string, phone: PhoneNumber | null = null) =>
  Linking.openURL(whatsAppUrl(message, phone));
