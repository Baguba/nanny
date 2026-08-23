"use client";

import { useActionState } from "react";
import { Card, Field, Input, Select, Textarea } from "@adera/ui/primitives";
import { SubmitButton, FormError } from "@/components/submit-button";
import { createJobAction } from "@/server/actions/marketplace.actions";
import { ADDIS_SUBCITIES } from "@/lib/utils";

export function JobPostForm({ defaultCity, defaultSubcity }: { defaultCity: string; defaultSubcity: string }) {
  const [state, action] = useActionState(createJobAction, null);

  return (
    <Card className="p-6 sm:p-8">
      <form action={action} className="space-y-5">
        <Field label="Job title" required error={state?.fieldErrors?.title}>
          <Input name="title" required minLength={10} maxLength={120}
            placeholder="e.g. Full-time nanny for 2 kids in Bole" />
        </Field>

        <Field label="Describe the role" hint="40+ characters — the more detail, the better the applicants"
          required error={state?.fieldErrors?.description}>
          <Textarea name="description" rows={6} required minLength={40} maxLength={3000}
            placeholder="Ages of children or type of housework, days & hours, expectations, whether cooking is needed, pets at home…" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Service needed" required>
            <Select name="serviceType" required defaultValue="NANNY">
              <option value="NANNY">Nanny &amp; childcare</option>
              <option value="HOUSEMAID">Housekeeping</option>
            </Select>
          </Field>
          <Field label="Sub-city" required error={state?.fieldErrors?.subcity}>
            <Select name="subcity" required defaultValue={defaultSubcity}>
              <option value="" disabled>Select…</option>
              {ADDIS_SUBCITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
        </div>
        <input type="hidden" name="city" value={defaultCity} />

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Start date" hint="optional">
            <Input type="date" name="startAt" />
          </Field>
          <Field label="Budget min (ETB/hr)" hint="optional">
            <Input type="number" name="budgetMinBirr" min={30} max={2000} step={10} placeholder="150" />
          </Field>
          <Field label="Budget max (ETB/hr)" hint="optional">
            <Input type="number" name="budgetMaxBirr" min={30} max={2000} step={10} placeholder="250" />
          </Field>
        </div>

        <Field label="Schedule note" hint="optional">
          <Input name="scheduleNote" maxLength={140} placeholder="e.g. Mon–Fri · 08:00–17:00" />
        </Field>

        <FormError error={state?.error} />
        <SubmitButton size="lg" className="w-full" pendingLabel="Publishing…">Publish job post</SubmitButton>
      </form>
    </Card>
  );
}
