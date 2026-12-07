import { expect, test, vi } from 'vitest';
import { releaseTransaction } from './release-transaction.mjs';

test('successful release verifies its version without rolling back', async () => {
  const restore = vi.fn();
  const verify = vi.fn();
  expect(await releaseTransaction({ deploy: async () => 'new', verify, restore, verifyRestored: vi.fn() })).toBe('new');
  expect(verify).toHaveBeenCalledWith('new');
  expect(restore).not.toHaveBeenCalled();
});

test.each(['upload', 'public checks'])('failure during %s restores and verifies the previous release', async phase => {
  const order: string[] = [];
  const failure = new Error(phase);
  const transaction = releaseTransaction({
    deploy: async () => { if (phase === 'upload') throw failure; return 'new'; },
    verify: async () => { throw failure; },
    restore: async () => { order.push('restore'); },
    verifyRestored: async () => { order.push('verify restored'); },
  });
  await expect(transaction).rejects.toMatchObject({ cause: failure });
  expect(order).toEqual(['restore', 'verify restored']);
});

test('an unverified rollback reports both failures', async () => {
  const releaseFailure = new Error('bad release');
  const rollbackFailure = new Error('bad restore');
  await expect(releaseTransaction({
    deploy: async () => { throw releaseFailure; }, verify: vi.fn(),
    restore: async () => {}, verifyRestored: async () => { throw rollbackFailure; },
  })).rejects.toMatchObject({ errors: [releaseFailure, rollbackFailure] });
});
