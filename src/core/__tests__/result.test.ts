import { appError } from '../errors/app-error';
import { err, ok } from '../result/result';

describe('Result', () => {
  it('wraps success and failure', () => {
    const error = appError('conflict', 'Slot already taken');

    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err(error)).toEqual({ ok: false, error });
  });
});
