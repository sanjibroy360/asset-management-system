import { loginSchema } from "@asset-status/shared";
import { UserModel } from "../../db/models/user.js";
import { AppError } from "../../http/errors.js";
import { verifyPassword } from "./password.js";
import { signAccessToken } from "./token.js";

export class LoginFailed extends AppError {
  constructor(
    readonly attemptedEmail: string,
    readonly actorId: string | null,
    readonly actorEmail: string | null,
  ) {
    super(401, "UNAUTHORIZED", "Invalid email or password");
  }
}

export async function login(input: unknown, secret: string) {
  const credentials = loginSchema.parse(input);
  const user = await UserModel.findOne({ email: credentials.email })
    .select("+passwordHash")
    .lean();

  if (!user?.passwordHash) {
    throw new LoginFailed(credentials.email, null, null);
  }

  const actorId = String(user._id);
  const matches = await verifyPassword(credentials.password, user.passwordHash);

  if (!matches) {
    throw new LoginFailed(credentials.email, actorId, user.email);
  }

  if (user.role !== "VIEWER" && user.role !== "OPERATOR") {
    throw new LoginFailed(credentials.email, actorId, user.email);
  }

  const token = signAccessToken(
    {
      sub: actorId,
      email: user.email,
      role: user.role,
    },
    secret,
  );

  return {
    token,
    user: {
      id: actorId,
      email: user.email,
      role: user.role,
    },
  };
}
