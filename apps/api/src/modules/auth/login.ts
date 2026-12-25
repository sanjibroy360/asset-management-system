import { loginSchema } from "@asset-status/shared";
import { UserModel } from "../../db/models/user.js";
import { AppError } from "../../http/errors.js";
import { verifyPassword } from "./password.js";
import { signAccessToken } from "./token.js";

const invalidLogin = new AppError(
  401,
  "UNAUTHORIZED",
  "Invalid email or password",
);

export async function login(input: unknown, secret: string) {
  const credentials = loginSchema.parse(input);
  const user = await UserModel.findOne({ email: credentials.email })
    .select("+passwordHash")
    .lean();

  if (!user?.passwordHash) {
    throw invalidLogin;
  }

  const matches = await verifyPassword(credentials.password, user.passwordHash);

  if (!matches) {
    throw invalidLogin;
  }

  if (user.role !== "VIEWER" && user.role !== "OPERATOR") {
    throw invalidLogin;
  }

  const token = signAccessToken(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
    },
    secret,
  );

  return {
    token,
    user: {
      id: String(user._id),
      email: user.email,
      role: user.role,
    },
  };
}
