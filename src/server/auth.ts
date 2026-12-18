// Accounts. Better Auth handles passwords, sessions and the email links
import { APIError, betterAuth, type BetterAuthOptions } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { oldEnough } from "../age.ts";
import { terms } from "../terms.ts";

type Setup = {
  database: BetterAuthOptions["database"];
  site?: string;
  secret?: string;
  send: (to: string, subject: string, text: string) => Promise<void>;
  later: (work: Promise<unknown>) => void;
};

export const makeAuth = ({ database, site, secret, send, later }: Setup) => {
  if (!site || !secret) throw new Error("SITE and SECRET have to be set");
  const mail = async (to: string, subject: string, text: string) => later(send(to, subject, text));

  return betterAuth({
    database,
    secret,
    baseURL: site,
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => mail(user.email, "Reset your password", `Pick a new RunThisThing password here:\n${url}\n\nIf you didn't ask for this, ignore it and nothing changes.`),
      onExistingUserSignUp: ({ user }) => mail(user.email, "You already have an account", `Someone tried to sign up for RunThisThing with this email, but it already has an account.\n\nSign in, or reset your password if you forgot it: ${site}`),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) => mail(user.email, "Confirm your email", `Confirm your email for RunThisThing here:\n${url}\n\nIf this wasn't you, ignore it.`),
    },
    // a new email has to be okayed from the old one first, then confirmed from the new one
    user: {
      additionalFields: { terms: { type: "string", required: false } },
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: ({ user, newEmail, url }) => mail(user.email, "Change your email?", `Someone asked to change your RunThisThing email to ${newEmail}. To let them, open this:\n${url}\n\nIf it wasn't you, ignore it and change your password.`),
      },
      deleteUser: { enabled: true },
    },
    account: { accountLinking: { disableImplicitLinking: true } }, // a matching email isn't proof it's the same person
    session: { expiresIn: 30 * 86400 },
    rateLimit: {
      enabled: true,
      storage: "database",
      // a whole classroom can share one address, so these aren't too strict
      customRules: { "/sign-in/email": { window: 60, max: 20 }, "/sign-up/email": { window: 60, max: 10 } },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      backgroundTasks: { handler: later },
    },
    hooks: {
      before: createAuthMiddleware(async ctx => {
        if (ctx.path === "/sign-up/email" && !oldEnough(ctx.body?.born)) throw new APIError("FORBIDDEN", { message: "You can't make an account right now." });
        if (ctx.path === "/sign-up/email" && ctx.body?.terms !== terms) throw new APIError("BAD_REQUEST", { message: "Agree to the Terms to make an account." });
      }),
    },
  });
};
