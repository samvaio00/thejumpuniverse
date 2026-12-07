/** Keep a failed deployment failed, even when its recovery succeeds. */
export async function releaseTransaction({ deploy, verify, restore, verifyRestored }) {
  try {
    const result = await deploy();
    await verify(result);
    return result;
  } catch (releaseError) {
    try {
      await restore();
      await verifyRestored();
    } catch (restoreError) {
      throw new AggregateError([releaseError, restoreError], 'Release failed and rollback could not be verified');
    }
    throw new Error('Release failed; previous deployment restored and verified', { cause: releaseError });
  }
}
