"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Card, Field, Input } from "@adera/ui/primitives";
import { cn } from "@adera/ui/primitives";
import { SubmitButton, FormError } from "@/components/submit-button";
import { registerAction } from "@/server/actions/auth.actions";

export function RegisterForm({ initialRole }: { initialRole?: string }) {
  const [role, setRole] = useState<"PARENT" | "CAREGIVER">(
    initialRole === "CAREGIVER" ? "CAREGIVER" : "PARENT",
  );
  const [state, action] = useActionState(registerAction, null);

  return (
    <Card className="p-7 sm:p-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Join Adera</h1>
      <p className="mt-2 text-sm text-pine-900/60">Free to join. Verified community. Pay and get paid in birr.</p>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-pine-900/[0.05] p-1.5">
        {(
          [
            ["PARENT", "I need care", "For my family or home"],
            ["CAREGIVER", "I provide care", "Nanny or housemaid work"],
          ] as const
        ).map(([value, label, hint]) => (
          <button
            key={value}
            type="button"
            onClick={() => setRole(value)}
            className={cn(
              "rounded-lg px-3 py-2.5 text-left transition",
              role === value ? "bg-white shadow-sm" : "hover:bg-white/50",
            )}
          >
            <span className="block text-sm font-semibold text-pine-950">{label}</span>
            <span className="block text-xs text-pine-900/55">{hint}</span>
          </button>
        ))}
      </div>

      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="role" value={role} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" required>
            <Input name="firstName" required minLength={2} placeholder="Daniel" autoComplete="given-name" />
          </Field>
          <Field label="Last name" required>
            <Input name="lastName" required minLength={2} placeholder="Girma" autoComplete="family-name" />
          </Field>
        </div>
        <Field label="Email" required>
          <Input type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Field label="Mobile number" hint="+251…" required error={state?.fieldErrors?.phone}>
          <Input name="phone" required placeholder="+251911234567" autoComplete="tel" />
        </Field>
        <Field label="Password" hint="10+ chars, letters & numbers" required error={state?.fieldErrors?.password}>
          <Input type="password" name="password" required autoComplete="new-password" />
        </Field>
        <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-pine-900/70">
          <input type="checkbox" name="acceptTerms" value="true" required className="mt-0.5 h-4 w-4 accent-pine-800" />
          I agree to the Adera community rules: real identities only, no off-platform payments, and honest reviews.
        </label>
        <FormError error={state?.error} />
        <SubmitButton className="w-full" size="lg" pendingLabel="Creating account…">
          Create my account
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-pine-900/65">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
          Log in
        </Link>
      </p>
    </Card>
  );
}
