"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, Loader2 } from "lucide-react";
import { Card, Field, Input, Select, Textarea, cn } from "@adera/ui/primitives";
import { UploadField } from "@/components/upload-field";
import {
  caregiverBasicsAction,
  caregiverProfileAction,
  caregiverEducationAction,
  caregiverContactAction,
  caregiverPayoutAction,
  submitForVerificationAction,
} from "@/server/actions/onboarding.actions";
import { LANGUAGES, SKILL_SUGGESTIONS } from "@/lib/utils";

const STEPS = ["Service", "Your story", "Education", "Safety contact", "Payouts", "Documents"] as const;

interface ProfileState {
  serviceTypes: string[];
  yearsExperience: number;
  hourlyRateBirr: number;
  tagline: string;
  bio: string;
  languages: string[];
  skills: string[];
  educationLevel: string;
  educationDetail: string;
}

export function CaregiverWizard({
  initial,
}: {
  initial: {
    firstName: string;
    hasIdDoc: boolean;
    hasEduDoc: boolean;
    verification: string | null;
    profile: ProfileState;
    contact: { emergencyName: string; emergencyPhone: string };
    payout: { bankName: string; bankAccountName: string; bankAccountNumber: string };
  };
}) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<ProfileState>(initial.profile);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  function update<K extends keyof ProfileState>(key: K, value: ProfileState[K]) {
    setP((prev) => ({ ...prev, [key]: value }));
  }

  function makeHandler(
    serverAction: (prev: unknown, fd: FormData) => Promise<{ error?: string; ok?: boolean }>,
    nextStep: () => void,
  ) {
    return async (fd: FormData): Promise<void> => {
      setError(null);
      setSaving(true);
      try {
        const res = await serverAction(null, fd);
        if (res?.error) setError(res.error);
        else nextStep();
      } finally {
        setSaving(false);
      }
    };
  }

  async function handleSubmitAll() {
    setError(null);
    setSaving(true);
    try {
      const res = await submitForVerificationAction();
      if (res?.error) setError(res.error);
      else window.location.href = "/dashboard/profile";
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex gap-1.5 px-6 pt-6">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(i)}
            className={cn(
              "flex-1 rounded-full py-1 text-[10px] font-semibold uppercase tracking-wide transition",
              i === step
                ? "bg-pine-900 text-cream-50"
                : i < step
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-pine-900/[0.07] text-pine-900/40",
            )}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>

      <div className="p-6 sm:p-8">
        {error && (
          <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </p>
        )}

        {initial.verification && ["SUBMITTED", "UNDER_REVIEW", "VERIFIED"].includes(initial.verification) ? (
          <SubmittedNotice verification={initial.verification} />
        ) : (
          <>
            {step === 0 && (
              <form action={makeHandler(caregiverBasicsAction, () => setStep(1))}>
                {p.serviceTypes.map((t) => (
                  <input key={t} type="hidden" name="serviceTypes[]" value={t} />
                ))}
                <h2 className="font-display text-2xl font-semibold text-pine-950">What do you do?</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {([
                    ["NANNY", "🧸", "Nanny & childcare"],
                    ["HOUSEMAID", "🏡", "Housekeeping"],
                  ] as const).map(([value, emoji, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        update("serviceTypes",
                          p.serviceTypes.includes(value)
                            ? p.serviceTypes.filter((x) => x !== value)
                            : [...p.serviceTypes, value])
                      }
                      className={cn(
                        "rounded-2xl border-2 p-4 text-left transition",
                        p.serviceTypes.includes(value)
                          ? "border-pine-700 bg-pine-50/70"
                          : "border-pine-900/12 hover:border-pine-900/35",
                      )}
                    >
                      <span className="text-2xl">{emoji}</span>
                      <span className="mt-1.5 block text-sm font-semibold text-pine-950">{label}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="Years of experience" required>
                    <Input type="number" name="yearsExperience" min={0} max={50} value={p.yearsExperience}
                      onChange={(e) => update("yearsExperience", Number(e.target.value))} required />
                  </Field>
                  <Field label="Hourly rate (ETB)" hint="ETB 50–2,000" required>
                    <Input type="number" name="hourlyRateBirr" min={50} max={2000} step={10} value={p.hourlyRateBirr}
                      onChange={(e) => update("hourlyRateBirr", Number(e.target.value))} required />
                  </Field>
                </div>

                <StepFooter saving={saving} />
              </form>
            )}

            {step === 1 && (
              <form action={makeHandler(caregiverProfileAction, () => setStep(2))}>
                <h2 className="font-display text-2xl font-semibold text-pine-950">Tell families about yourself</h2>
                <div className="mt-5 space-y-4">
                  <Field label="Headline" hint={`${p.tagline.length}/90`} required>
                    <Input name="tagline" value={p.tagline} maxLength={90}
                      onChange={(e) => update("tagline", e.target.value)}
                      placeholder="e.g. Gentle, structured nanny with Montessori training" required />
                  </Field>
                  <Field label="About you" hint={`${p.bio.length}/2000 · minimum 80`} required>
                    <Textarea name="bio" rows={5} value={p.bio} maxLength={2000}
                      onChange={(e) => update("bio", e.target.value)}
                      placeholder="How long have you been caring for children or homes? What does a typical day look like with you?" />
                  </Field>
                  <Field label="Languages" hint="tap to select" required>
                    <ChipList
                      options={[...LANGUAGES]}
                      selected={p.languages}
                      onChange={(v) => update("languages", v)}
                      hiddenName="languages[]"
                      activeClass="border-pine-700 bg-pine-700 text-white"
                    />
                  </Field>
                  <Field label="Skills" hint="pick at least two" required>
                    <ChipList
                      options={[...SKILL_SUGGESTIONS.NANNY.slice(0, 8), ...SKILL_SUGGESTIONS.HOUSEMAID.slice(0, 6)]}
                      selected={p.skills}
                      onChange={(v) => update("skills", v)}
                      hiddenName="skills[]"
                      activeClass="border-clay-500 bg-clay-500 text-white"
                    />
                  </Field>
                </div>
                <StepFooter onBack={() => setStep(0)} saving={saving} />
              </form>
            )}

            {step === 2 && (
              <form action={makeHandler(caregiverEducationAction, () => setStep(3))}>
                <h2 className="font-display text-2xl font-semibold text-pine-950">Education &amp; training</h2>
                <p className="mt-1 text-sm text-pine-900/60">Families trust caregivers who can show learning — any level counts.</p>
                <div className="mt-5 space-y-4">
                  <Field label="Highest level" required>
                    <Select name="educationLevel" defaultValue={p.educationLevel || ""} required>
                      <option value="" disabled>Select…</option>
                      {["Primary", "High school", "Certificate", "Diploma", "Bachelor's degree", "Other"].map((lvl) => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Details" hint="school, year, subject…" required>
                    <Input name="educationDetail" placeholder="e.g. Diploma in Early Childhood Care, Alpha University College, 2017" required />
                  </Field>
                </div>
                <StepFooter onBack={() => setStep(1)} saving={saving} />
              </form>
            )}

            {step === 3 && (
              <form action={makeHandler(caregiverContactAction, () => setStep(4))}>
                <h2 className="font-display text-2xl font-semibold text-pine-950">Emergency contact</h2>
                <p className="mt-1 text-sm text-pine-900/60">
                  Someone we can reach during your working hours. Families never see this.
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Field label="Contact name" required>
                    <Input name="emergencyName" placeholder="Full name" required minLength={3} defaultValue={initial.contact.emergencyName} />
                  </Field>
                  <Field label="Their mobile number" hint="+251…" required>
                    <Input name="emergencyPhone" placeholder="+251911234567" required defaultValue={initial.contact.emergencyPhone} />
                  </Field>
                </div>
                <StepFooter onBack={() => setStep(2)} saving={saving} />
              </form>
            )}

            {step === 4 && (
              <form action={makeHandler(caregiverPayoutAction, () => setStep(5))}>
                <h2 className="font-display text-2xl font-semibold text-pine-950">Where should we pay you?</h2>
                <p className="mt-1 text-sm text-pine-900/60">
                  After each completed session your earnings are released here. Double-check the account number.
                </p>
                <div className="mt-5 space-y-4">
                  <Field label="Bank" required>
                    <Select name="bankName" required defaultValue={initial.payout.bankName || ""}>
                      <option value="" disabled>Select your bank…</option>
                      {["Commercial Bank of Ethiopia", "Awash Bank", "Dashen Bank", "Bank of Abyssinia", "Cooperative Bank of Oromia", "Zemen Bank", "Telebirr wallet"].map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Account holder name" required>
                    <Input name="bankAccountName" required defaultValue={initial.payout.bankAccountName} />
                  </Field>
                  <Field label="Account number" hint="digits only" required>
                    <Input name="bankAccountNumber" inputMode="numeric" required pattern="\d{8,20}" title="8–20 digits" defaultValue={initial.payout.bankAccountNumber} />
                  </Field>
                </div>
                <StepFooter onBack={() => setStep(3)} saving={saving} />
              </form>
            )}

            {step === 5 && (
              <DocsStep
                hasIdDoc={initial.hasIdDoc}
                hasEduDoc={initial.hasEduDoc}
                firstName={initial.firstName}
                saving={saving}
                onBack={() => setStep(4)}
                onSubmit={handleSubmitAll}
              />
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function ChipList({
  options,
  selected,
  onChange,
  hiddenName,
  activeClass,
}: {
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
  hiddenName: string;
  activeClass: string;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(selected.includes(opt) ? selected.filter((x) => x !== opt) : [...selected, opt])}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[13px] transition",
              selected.includes(opt)
                ? activeClass
                : "border-pine-900/15 bg-white text-pine-900 hover:border-pine-900/40",
            )}
          >
            {opt}
          </button>
        ))}
      </div>
      {selected.map((s) => (
        <input key={s} type="hidden" name={hiddenName} value={s} />
      ))}
    </>
  );
}

function StepFooter({ onBack, saving }: { onBack?: () => void; saving: boolean }) {
  return (
    <div className="mt-8 flex items-center justify-between border-t border-pine-900/10 pt-5">
      {onBack ? (
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-medium text-pine-900/60 hover:text-pine-950">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
      ) : (
        <span />
      )}
      <button type="submit" disabled={saving}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-pine-900 px-6 text-sm font-medium text-cream-50 shadow-sm transition hover:bg-pine-800 disabled:opacity-45">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        Save &amp; continue
      </button>
    </div>
  );
}

function DocsStep({
  hasIdDoc,
  hasEduDoc,
  firstName,
  saving,
  onBack,
  onSubmit,
}: {
  hasIdDoc: boolean;
  hasEduDoc: boolean;
  firstName: string;
  saving: boolean;
  onBack: () => void;
  onSubmit: () => Promise<void>;
}) {
  const router = useRouter();
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-pine-950">Documents &amp; photo, {firstName}</h2>
      <p className="mt-1 text-sm text-pine-900/60">
        These make you searchable. Stored privately — only Adera reviewers see them.
      </p>

      <div className="mt-5 space-y-5">
        <UploadField kind="avatar" label="Profile photo" name="__avatar" hint="A warm, clear photo gets up to 3× more bookings." onUploaded={() => router.refresh()} />
        <UploadField kind="NATIONAL_ID" label={`National ID ${hasIdDoc ? "(already uploaded ✓)" : ""}`} name="idDocKeyUnused" onUploaded={() => router.refresh()} />
        <UploadField kind="EDUCATION" label={`Education document ${hasEduDoc ? "(already uploaded ✓)" : ""}`} name="eduDocKeyUnused" hint="Certificate, diploma, student card…" onUploaded={() => router.refresh()} />
      </div>

      {hasIdDoc && hasEduDoc && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] leading-relaxed text-emerald-900">
          Your ID and education document are uploaded and queued for review. You can submit now — adding a photo first
          will strengthen your profile.
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t border-pine-900/10 pt-5">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-medium text-pine-900/60 hover:text-pine-950">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <button
          type="button"
          disabled={!hasIdDoc || !hasEduDoc || saving}
          onClick={async () => {
            await onSubmit();
            router.refresh();
          }}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-pine-900 px-6 text-sm font-medium text-cream-50 shadow-sm transition hover:bg-pine-800 disabled:opacity-45"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit for verification
        </button>
      </div>
      {(!hasIdDoc || !hasEduDoc) && (
        <p className="mt-3 text-right text-xs text-pine-900/45">Upload both documents to enable submission.</p>
      )}
    </div>
  );
}

function SubmittedNotice({ verification }: { verification: string }) {
  return (
    <div className="py-6 text-center">
      {verification === "VERIFIED" ? (
        <>
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-pine-950">You&rsquo;re verified!</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-pine-900/60">Your profile is live in search.</p>
        </>
      ) : (
        <>
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-clay-500" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-pine-950">Verification in progress</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-pine-900/60">
            Our team is reviewing your documents (usually under 24 hours). You&rsquo;ll get a notification the moment
            your profile goes live.
          </p>
        </>
      )}
      <a href="/dashboard/profile" className="mt-6 inline-flex h-11 items-center rounded-xl bg-pine-900 px-6 text-sm font-medium text-cream-50 transition hover:bg-pine-800">
        Go to my dashboard
      </a>
    </div>
  );
}
