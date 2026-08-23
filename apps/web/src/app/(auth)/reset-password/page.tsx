import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@adera/ui/primitives";
import { ResetPasswordForm } from "../verify-email/forms";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <Card className="p-7 text-center sm:p-8">
        <h1 className="font-display text-2xl font-semibold text-pine-950">Missing reset token</h1>
        <p className="mt-2 text-sm text-pine-900/60">
          Use the exact link from your email, or{" "}
          <Link href="/forgot-password" className="font-semibold text-pine-800 underline">request a new one</Link>.
        </p>
      </Card>
    );
  }
  return <ResetPasswordForm token={token} />;
}
