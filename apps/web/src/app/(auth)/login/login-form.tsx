"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Card, Field, Input } from "@adera/ui/primitives";
import { cn } from "@adera/ui/primitives";
import { SubmitButton, FormError } from "@/components/submit-button";
import { loginAction } from "@/server/actions/auth.actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, null);

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Welcome back</h1>
      <p className="mt-2 text-sm text-pine-900/60">Log in to manage bookings, messages and more.</p>

      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Email" required>
          <Input type="email" name="email" autoComplete="email" required placeholder="you@example.com" />
        </Field>
        <Field label="Password" required>
          <Input type="password" name="password" autoComplete="current-password" required />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-[13px] font-medium text-pine-700 hover:underline">
            Forgot password?
          </Link>
        </div>
        <FormError error={state?.error} />
        <SubmitButton className="w-full" size="lg" pendingLabel="Signing in…">Log in</SubmitButton>
      </form>

      <Divider className="my-6" label="new here?" />
      <p className="text-center text-sm text-pine-900/65">
        Join Adera — it&rsquo;s free.{" "}
        <Link href="/register?role=PARENT" className="font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2 hover:text-pine-950">As a parent</Link>
        {" or "}
        <Link href="/register?role=CAREGIVER" className="font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2 hover:text-pine-950">as a caregiver</Link>.
      </p>
      <p className="mt-4 rounded-xl bg-pine-900/[0.04] px-4 py-3 text-center text-xs leading-relaxed text-pine-900/60">
        Demo accounts: <code>daniel@example.com</code> (parent), <code>hanna.tesfaye@example.com</code> (caregiver),{" "}
        <code>admin@adera.et</code> (admin) — password <code>Password123!</code>
      </p>
    </Card>
  );
}

function Divider({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn("relative my-6", className)}>
      <hr className="border-pine-900/10" />
      {label && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-pine-900/40">
          {label}
        </span>
      )}
    </div>
  );
}
