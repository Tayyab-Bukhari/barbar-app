import { maskPhone, parsePakistaniMobile, toWhatsAppNumber } from '../domain/phone';

describe('phone', () => {
  it.each(['03001234567', '+92 300 1234567', '92-300-1234567', '0092 3001234567', '3001234567'])(
    'normalises %s',
    (input) => {
      expect(parsePakistaniMobile(input)).toBe('+923001234567');
    },
  );

  it.each(['', '12345', '02112345678', '030012345678', '9812345210', 'abcdefghijk'])(
    'rejects "%s"',
    (input) => {
      expect(parsePakistaniMobile(input)).toBeNull();
    },
  );

  it('masks and formats for WhatsApp', () => {
    const phone = parsePakistaniMobile('03001234567')!;

    expect(maskPhone(phone)).toBe('+92 300 XXXXX67');
    expect(toWhatsAppNumber(phone)).toBe('923001234567');
  });
});
