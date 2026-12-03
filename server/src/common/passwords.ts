import { randomInt } from 'node:crypto';

const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
const DIGITS = '23456789';

/** Random one-time password with a letter and a digit, avoiding look-alike characters. */
export function temporaryPassword(length = 12): string {
  const pool = LETTERS + DIGITS;
  const chars = Array.from(
    { length: length - 2 },
    () => pool[randomInt(pool.length)]!,
  );
  chars.push(
    LETTERS[randomInt(LETTERS.length)]!,
    DIGITS[randomInt(DIGITS.length)]!,
  );
  // Fisher-Yates shuffle so the guaranteed characters are not always last.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}

/** At least 8 characters with a letter and a number. */
export const isStrongPassword = (password: string): boolean =>
  password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
