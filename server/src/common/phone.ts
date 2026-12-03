/** Pakistani mobile numbers, stored in E.164 form: +923001234567. */
export const PHONE_PATTERN = /^\+923\d{9}$/;

export function normalizePhone(input: unknown): unknown {
  if (typeof input !== 'string') return input;
  const match = /^(?:\+92|0092|92|0)?(3\d{9})$/.exec(
    input.replace(/[\s-]/g, ''),
  );
  return match ? `+92${match[1]}` : input;
}
