"use client";

import { useActionState } from "react";
import { Field, Input, Select, Card } from "@adera/ui/primitives";
import { SubmitButton } from "@/components/submit-button";
import { UploadField } from "@/components/upload-field";
import { saveParentOnboardingAction } from "@/server/actions/onboarding.actions";
import { ADDIS_SUBCITIES } from "@/lib/utils";

export function ParentOnboardingForm() {
  const [state, action] = useActionState(saveParentOnboardingAction, null);

  return (
    <Card className="p-6 sm:p-8">
      <form action={action} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sub-city" required error={state?.fieldErrors?.subcity}>
            <Select name="subcity" defaultValue="" required>
              <option value="" disabled>Select…</option>
              {ADDIS_SUBCITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Children in your care" hint="optional">
            <Input type="number" name="childrenCount" min={0} max={15} placeholder="e.g. 2" />
          </Field>
        </div>

        <Field label="Street / landmark" hint="shared with booked caregivers only" required error={state?.fieldErrors?.addressLine}>
          <Input name="addressLine" required minLength={5} maxLength={160} placeholder="e.g. Bole Michael, behind Getu Commercial, blue gate" />
        </Field>

        <Field label="Mobile number" hint="+251…" required>
          <Input name="phone" required placeholder="+251911234567" />
        </Field>

        <Field label="National ID number" required error={state?.fieldErrors?.nationalIdNumber}>
          <Input name="nationalIdNumber" required placeholder="As printed on your ID" pattern="[A-Za-z0-9][A-Za-z0-9 /-]{5,19}" />
        </Field>

        <UploadField
          kind="NATIONAL_ID"
          label="Upload your national ID"
          name="nationalIdDocKey"
          hint="PNG/JPG/PDF up to 8MB. Seen only by Adera's verification team."
        />

        <div className="grid gap-4 border-t border-pine-900/10 pt-5 sm:grid-cols-2">
          <Field label="Emergency contact name" hint="optional">
            <Input name="emergencyName" placeholder="A family member nearby" />
          </Field>
          <Field label="Emergency contact phone" hint="optional">
            <Input name="emergencyPhone" placeholder="+2519…" />
          </Field>
        </div>

        {state?.error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {state.error}
          </p>
        )}

        <SubmitButton size="lg" className="w-full" pendingLabel="Saving…">
          Finish & enter Adera
        </SubmitButton>
      </form>
    </Card>
  );
}
