import mongoose, { type ClientSession } from "mongoose";

export async function withTransaction<T>(
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();

  try {
    const box: { completed: boolean; value: T | undefined } = {
      completed: false,
      value: undefined,
    };

    await session.withTransaction(async () => {
      box.value = await work(session);
      box.completed = true;
    });

    if (!box.completed) {
      throw new Error("Transaction completed without a result");
    }

    return box.value as T;
  } finally {
    await session.endSession();
  }
}
