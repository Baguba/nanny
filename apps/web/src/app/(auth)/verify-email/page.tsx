import Link from "next/link";
import { CheckCircle2, MailWarning, XCircle } from "lucide-react";
import { Card } from "@adera/ui/primitives";
import { getCurrentUser } from "@/server/auth/guards";
import { verifyEmailAction } from "@/server/actions/auth.actions";
import { ResendButton } from "./resend-button";

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{ token }, user] = await Promise.all([searchParams, getCurrentUser()]);

  if (!user && !token) {
    return (
      <Card className="p-7 text-center sm:p-8">
        <MailWarning className="mx-auto h-8 w-8 text-clay-500" />
        <h1 className="mt-3 font-display text-2xl font-semibold">Log in first</h1>
        <p className="mt-2 text-sm text-pine-900/60">You need an account to verify your email.</p>
        <Link href="/login" className="mt-4 inline-block font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
          Go to login
        </Link>
      </Card>
    );
  }

  if (token) {
    const result = await verifyEmailAction(token);
    if (result.ok) {
      return (
        <Card className="p-7 text-center sm:p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-pine-950">Email verified</h1>
          <p className="mt-2 text-sm text-pine-900/65">
            Welcome to the community. Bookings, messaging and applications are now unlocked.
          </p>
          <Link href="/dashboard" className="mt-6 inline-flex h-11 items-center rounded-xl bg-pine-900 px-6 font-medium text-cream-50 transition hover:bg-pine-800">
            Go to dashboard
          </Link>
        </Card>
      );
    }
    return (
      <Card className="p-7 text-center sm:p-8">
        <XCircle className="mx-auto h-10 w-10 text-red-600" />
        <h1 className="mt-3 font-display text-2xl font-semibold text-pine-950">Link invalid or expired</h1>
        <p className="mt-2 text-sm text-pine-900/60">
          Verification links last 48 hours. Log in and request a fresh email.
        </p>
        <Link href="/login" className="mt-5 inline-block font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
          Back to login
        </Link>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card className="p-7 text-center sm:p-8">
        <MailWarning className="mx-auto h-8 w-8 text-clay-500" />
        <h1 className="mt-3 font-display text-2xl font-semibold">Log in first</h1>
        <Link href="/login" className="mt-4 inline-block font-semibold text-pine-800 underline decoration-clay-400 underline-offset-2">
          Go to login
        </Link>
      </Card>
    );
  }

  if (user.emailVerifiedAt) {
    return (
      <Card className="p-7 text-center sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h1 className="mt-3 font-display text-2xl font-semibold text-pine-950">Already verified</h1>
        <p className="mt-2 text-sm text-pine-900/60">You&rsquo;re all set — every feature is unlocked.</p>
        <Link href="/dashboard" className="mt-5 inline-flex h-11 items-center rounded-xl bg-pine-900 px-6 font-medium text-cream-50 transition hover:bg-pine-800">
          Go to dashboard
        </Link>
      </Card>
    );
  }

  return (
    <Card className="p-7 sm:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
        <MailWarning className="h-6 w-6" />
      </div>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-pine-950">Check your inbox</h1>
      <p className="mt-2 text-sm leading-relaxed text-pine-900/65">
        We sent a verification link to <strong>{user.email}</strong>. Click it to unlock bookings, messaging and
        applications. In development the link is also printed in the server console.
      </p>
      <ResendButton />
    </Card>
  );
}
