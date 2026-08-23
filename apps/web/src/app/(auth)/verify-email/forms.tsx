"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, Field, Input } from "@adera/ui/primitives";
import { SubmitButton, FormError } from "@/components/submit-button";
import { forgotPasswordAction, resetPasswordAction } from "@/server/actions/auth.actions";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, null);

  if (state?.ok) {
    return (
      <Card className="p-7 sm:p-8">
        <h1 className="font-display text-2xl font-semibold text-pine-950">Check your inbox</h1>
        <p className="mt-2 text-sm text-pine-900/65">
          If that email has an account, a reset link is on its way (valid for one hour).
        </p>
        <Link href="/login" className="mt-4 inline-block font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
          Back to login
        </Link>
      </Card>
    );
  }

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Reset your password</h1>
      <p className="mt-2 text-sm text-pine-900/60">Enter your account email and we&rsquo;ll send a secure reset link.</p>
      <form action={action} className="mt-6 space-y-4">
        <Field label="Email" required>
          <Input type="email" name="email" required autoComplete="email" />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton className="w-full" pendingLabel="Sending…">Send reset link</SubmitButton>
      </form>
      <p className="mt-5 text-center text-sm text-pine-900/65">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
          Log in
        </Link>
      </p>
    </Card>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, null);

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Choose a new password</h1>
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="token" value={token} />
        <Field label="New password" hint="10+ chars, letters & numbers" required error={state?.fieldErrors?.password}>
          <Input type="password" name="password" required autoComplete="new-password" />
        </Field>
        <FormError error={state?.error} />
        <SubmitButton className="w-full">Save new password</SubmitButton>
      </form>
      <p className="mt-4 text-center text-xs text-pine-900/50">
        For security this logs out all devices using the old password.
      </p>
    </Card>
  );
}
