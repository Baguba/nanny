import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, Lock, ShieldCheck, Smartphone } from "lucide-react";
import type { PaymentMethod } from "@adera/database";
import { Card } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { getBookingForViewer } from "@/server/services/bookings.service";
import { isMockMode, isChapaEnabled, verifyChapaTransaction, settlePendingChapaPayment } from "@/server/services/payments.service";
import { PayForm } from "./pay-form";
import { formatETB, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ref?: string; tx_ref?: string; chapa?: string; status?: string; error?: string }>;
}) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, requireUser("/dashboard/bookings")]);
  const booking = await getBookingForViewer(id, user);
  if (!booking || booking.parentId !== user.id || booking.status !== "ACCEPTED") notFound();

  // Bulletproof: whenever the parent loads this page, ask Chapa directly whether
  // the pending payment completed. Handles the case where the gateway strips
  // or mangles redirect parameters.
  if (await settlePendingChapaPayment(booking.id)) {
    redirect(`/dashboard/bookings/${booking.id}?paid=1`);
  }

  // Returning from the Chapa hosted checkout. Chapa may keep our params
  // (?ref=...&chapa=return) or append its own (?tx_ref=...&status=...), so accept both.
  const txFromChapa = sp.tx_ref && sp.tx_ref.startsWith("ADERA-") ? sp.tx_ref : undefined;
  const returnRef = sp.ref ?? txFromChapa;
  if (returnRef && isChapaEnabled() && (sp.chapa === "return" || Boolean(txFromChapa) || sp.status === "success")) {
    const { paid } = await verifyChapaTransaction(returnRef);
    if (paid) redirect(`/dashboard/bookings/${booking.id}?paid=1`);
    // If verification failed, show error on the page
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <Link href={`/dashboard/bookings/${booking.id}`} className="inline-flex items-center gap-1.5 text-sm text-pine-900/55 hover:text-pine-950">
          <ArrowLeft className="h-4 w-4" /> Back to booking
        </Link>
        <Card className="p-6">
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-800">
            <p className="font-semibold">Payment could not be verified</p>
            <p className="mt-1 text-sm">The payment was not completed successfully. Please try again.</p>
            <Link href={`/dashboard/bookings/${booking.id}/pay`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-pine-800 underline">
              Try again <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const methods: [PaymentMethod, string, string][] = [
    ["CHAPA", "Chapa", "Cards & mobile banking via Chapa"],
    ["TELEBIRR", "Telebirr", "Pay with your Telebirr wallet"],
    ["CARD", "Card", "Visa · Mastercard"],
    ["BANK_TRANSFER", "Bank transfer", "CBE · Awash · Dashen"],
  ];
  const mock = isMockMode();

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <Link href={`/dashboard/bookings/${booking.id}`} className="inline-flex items-center gap-1.5 text-sm text-pine-900/55 hover:text-pine-950">
        <ArrowLeft className="h-4 w-4" /> Back to booking
      </Link>

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-clay-600">
          <Lock className="h-3.5 w-3.5" /> Secure checkout
        </div>
        <h1 className="mt-2 font-display text-2xl font-semibold text-pine-950">
          Confirm your {booking.serviceType === "NANNY" ? "nanny" : "housekeeping"} session
        </h1>
        <p className="mt-1 text-sm text-pine-900/60">
          {booking.caregiver.firstName} · {formatDateTime(booking.startAt)}
        </p>

        <div className="mt-5 rounded-xl bg-cream-100/70 px-4 py-3.5 text-sm">
          <div className="flex justify-between py-0.5"><span className="text-pine-900/65">{Math.round(booking.durationMinutes / 60)}h × {formatETB(booking.rateCents)}/hr</span><span className="font-medium">{formatETB(booking.subtotalCents)}</span></div>
          <div className="flex justify-between py-0.5"><span className="text-pine-900/55">Service fee</span><span className="text-pine-900/70">{formatETB(booking.feeCents)}</span></div>
          <div className="mt-1.5 flex justify-between border-t border-pine-900/10 pt-2">
            <span className="font-semibold">Total</span>
            <span className="font-display text-xl font-semibold">{formatETB(booking.totalCents)}</span>
          </div>
        </div>

        <PayForm bookingId={booking.id} mock={mock} methods={methods.map(([value, label, hint]) => ({ value, label, hint }))} />

        <ul className="mt-6 space-y-2 border-t border-pine-900/10 pt-5 text-[13px] leading-relaxed text-pine-900/60">
          <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Payment is confirmed instantly — the time is locked in automatically.</li>
          <li className="flex gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Funds are held by Adera and released after the session completes.</li>
          <li className="flex gap-2"><Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Cancel any time before start for an automatic refund to your source.</li>
        </ul>

        {mock && (
          <p className="mt-5 rounded-xl bg-sky-50 px-4 py-3 text-[13px] leading-relaxed text-sky-900">
            <strong>Dev mode:</strong> MOCK_PAYMENTS=true, so checkout simulates the Telebirr/Chapa gateway and
            auto-approves instantly.
          </p>
        )}
        {!mock && !isChapaEnabled() && (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
            <strong>Payments not fully configured:</strong> no payment provider key is set. Ask the admin to add the
            Chapa secret key (CHAPA_SECRET_KEY) in project settings.
          </p>
        )}
      </Card>
    </div>
  );
}
