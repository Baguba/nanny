"use client";

import { useActionState } from "react";
import { Card, Field, Input } from "@adera/ui/primitives";
import { SubmitButton, FormError } from "@/components/submit-button";
import { updateAccountAction, changePasswordAction } from "@/server/actions/onboarding.actions";

export function AccountForms({
  defaults,
  email,
}: {
  defaults: {
    firstName: string;
    lastName: string;
    phone: string;
    city: string;
    subcity: string;
    addressLine: string;
  };
  email: string;
}) {
  const [accountState, accountAction] = useActionState(updateAccountAction, null);
  const [passwordState, passwordAction] = useActionState(changePasswordAction, null);

  return (
    <>
      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-pine-950">Contact details</h2>
        <form action={accountAction} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" required>
              <Input name="firstName" defaultValue={defaults.firstName} required minLength={2} />
            </Field>
            <Field label="Last name" required>
              <Input name="lastName" defaultValue={defaults.lastName} required minLength={2} />
            </Field>
          </div>
          <Field label="Email" hint="contact support to change">
            <Input defaultValue={email} disabled />
          </Field>
          <Field label="Mobile number" required error={accountState?.fieldErrors?.phone}>
            <Input name="phone" defaultValue={defaults.phone} required placeholder="+251…" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City">
              <Input name="city" defaultValue={defaults.city} placeholder="Addis Ababa" />
            </Field>
            <Field label="Sub-city">
              <Input name="subcity" defaultValue={defaults.subcity} />
            </Field>
          </div>
          <Field label="Street / landmark" error={accountState?.fieldErrors?.addressLine}>
            <Input name="addressLine" defaultValue={defaults.addressLine} placeholder="Behind … , blue gate" />
          </Field>
          <FormError error={accountState?.error} />
          {accountState?.ok && <p className="text-sm font-medium text-emerald-700">Saved ✓</p>}
          <SubmitButton>Save changes</SubmitButton>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-pine-950">Change password</h2>
        <form action={passwordAction} className="mt-4 space-y-4">
          <Field label="Current password" required>
            <Input type="password" name="currentPassword" required autoComplete="current-password" />
          </Field>
          <Field label="New password" hint="10+ chars, letters & numbers" required>
            <Input type="password" name="newPassword" required autoComplete="new-password" />
          </Field>
          <FormError error={passwordState?.error} />
          {passwordState?.ok && <p className="text-sm font-medium text-emerald-700">Password updated ✓</p>}
          <SubmitButton variant="outline">Update password</SubmitButton>
        </form>
      </Card>
    </>
  );
}
