import { describe, expect, it } from 'vitest';
import { RequestQueue } from '../../src/background/request-queue';
import { CancelledError } from '../../src/shared/errors';

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

describe('RequestQueue', () => {
  it('never runs more jobs at once than allowed', async () => {
    const queue = new RequestQueue(2);
    let running = 0;
    let mostRunning = 0;
    const job = async () => {
      running = running + 1;
      mostRunning = Math.max(mostRunning, running);
      await wait(10);
      running = running - 1;
    };
    const signal = new AbortController().signal;
    await Promise.all([1, 2, 3, 4, 5].map(() => queue.addJob(job, 0, signal)));
    expect(mostRunning).toBe(2);
  });

  it('starts the nearest post first', async () => {
    const queue = new RequestQueue(1);
    const order: number[] = [];
    const signal = new AbortController().signal;
    const blocker = queue.addJob(() => wait(10), 0, signal);
    const far = queue.addJob(async () => { order.push(900); }, 900, signal);
    const near = queue.addJob(async () => { order.push(10); }, 10, signal);
    await Promise.all([blocker, far, near]);
    expect(order).toEqual([10, 900]);
  });

  it('drops a waiting job when it is cancelled', async () => {
    const queue = new RequestQueue(1);
    const signal = new AbortController().signal;
    const blocker = queue.addJob(() => wait(10), 0, signal);
    const controller = new AbortController();
    const cancelled = queue.addJob(async () => 'ran', 1, controller.signal);
    controller.abort();
    await expect(cancelled).rejects.toBeInstanceOf(CancelledError);
    await blocker;
  });
});
