import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/password-reset";
import { emailPrintedToTerminal, passwordResetAvailable } from "@/lib/mailer";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto w-full max-w-sm px-4 pb-16 pt-12 sm:pt-20">
      {passwordResetAvailable() ? (
        <ForgotPasswordForm emailInTerminal={emailPrintedToTerminal()} />
      ) : (
        <div className="animate-pop">
          <h1 className="font-wide text-3xl font-extrabold tracking-tight">Password reset is off</h1>
          <p className="mt-2 text-ink-2">
            This copy of Lostbox can&apos;t send email, so passwords can&apos;t be reset here. Create a new
            account instead.
          </p>
          <Link href="/signup" className="btn btn-ink mt-6">
            Create an account
          </Link>
        </div>
      )}
    </div>
  );
}
