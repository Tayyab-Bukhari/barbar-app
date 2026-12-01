import { repositoriesFor, NOW } from '@/test/fixtures';

import { findMyPosition } from '../domain/usecases/queue-position';

describe('queue position', () => {
  it('counts people ahead and the work left for my stylist', async () => {
    const { bookings } = await repositoriesFor('ahmed');
    const position = findMyPosition(await bookings.listQueue(), NOW);

    // Two in chairs ahead, as in the blueprint; only Raza's haircut (20 min left) delays Ahmed.
    expect(position).toMatchObject({ ahead: 2, waitMinutes: 20 });
  });

  it('is zero once in the chair and null when not queued', async () => {
    const { bookings } = await repositoriesFor('ahmed');
    const queue = await bookings.listQueue();
    const seated = queue.map((q) => (q.isMine ? { ...q, status: 'in-progress' as const } : q));

    expect(findMyPosition(seated, NOW)).toMatchObject({ ahead: 0, waitMinutes: 0 });
    expect(
      findMyPosition(
        queue.filter((q) => !q.isMine),
        NOW,
      ),
    ).toBeNull();
  });
});
