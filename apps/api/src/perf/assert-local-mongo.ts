export function assertLocalMongoUri(
  uri: string,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): void {
  if (nodeEnv === "production") {
    throw new Error("10,000-asset measurements refuse production");
  }

  const lower = uri.toLowerCase();

  if (
    lower.includes("mongodb+srv://") ||
    lower.includes("mongodb.net") ||
    lower.includes("atlas")
  ) {
    throw new Error("10,000-asset measurements refuse hosted MongoDB URIs");
  }

  if (
    !lower.includes("127.0.0.1") &&
    !lower.includes("localhost") &&
    !lower.includes("mongo:")
  ) {
    throw new Error("10,000-asset measurements require a local MongoDB URI");
  }
}
