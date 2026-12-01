import { formatPKR, fromRupees, paisa, percentOf, sum } from '../domain/money';

describe('money', () => {
  it('matches the 40% commission example in the blueprint', () => {
    const work = [4300, 3100, 2800, 4400].map(fromRupees);
    const commission = work.map((amount) => percentOf(amount, 40));

    expect(commission).toEqual([1720, 1240, 1120, 1760].map(fromRupees));
    expect(sum(commission)).toBe(fromRupees(5840));
  });

  it.each([
    [0, 'Rs 0'],
    [380, 'Rs 380'],
    [14600, 'Rs 14,600'],
    [1234567, 'Rs 1,234,567'],
    [99.5, 'Rs 99.50'],
  ])('formats %p rupees as %s', (rupees, expected) => {
    expect(formatPKR(fromRupees(rupees))).toBe(expected);
  });

  it('rounds half a paisa up', () => {
    expect(percentOf(paisa(125), 10)).toBe(13);
  });

  it('rejects invalid amounts and percentages', () => {
    expect(() => paisa(1.5)).toThrow(RangeError);
    expect(() => paisa(-1)).toThrow(RangeError);
    expect(() => percentOf(paisa(100), 101)).toThrow(RangeError);
  });
});
