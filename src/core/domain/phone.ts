/** Pakistani mobile number in E.164 form, e.g. +923001234567. */
export type PhoneNumber = string & { readonly __brand: 'PhoneNumber' };

export function parsePakistaniMobile(input: string): PhoneNumber | null {
  const match = /^(?:\+92|0092|92|0)?(3\d{9})$/.exec(input.replace(/[\s-]/g, ''));
  return match ? (`+92${match[1]}` as PhoneNumber) : null;
}

/** Masked form for screens and logs: +92 300 XXXXX67. */
export const maskPhone = (phone: PhoneNumber): string =>
  `+92 ${phone.slice(3, 6)} XXXXX${phone.slice(-2)}`;

/** Digits-only form used by wa.me links. */
export const toWhatsAppNumber = (phone: PhoneNumber): string => phone.slice(1);
