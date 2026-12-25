let ruleWriteQueue: Promise<void> = Promise.resolve();

export async function withRuleWriteLock<T>(work: () => Promise<T>): Promise<T> {
  let release: () => void = () => undefined;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = ruleWriteQueue;
  ruleWriteQueue = previous.then(() => next);

  await previous;

  try {
    return await work();
  } finally {
    release();
  }
}
