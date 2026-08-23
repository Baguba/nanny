import { Card } from "@adera/ui/primitives";
import { requireUser } from "@/server/auth/guards";
import { prisma } from "@adera/database";
import { AccountForms } from "./account-forms";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser("/dashboard/settings");
  const dbUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Settings</h1>
      </header>

      <AccountForms
        defaults={{
          firstName: dbUser.firstName,
          lastName: dbUser.lastName,
          phone: dbUser.phone ?? "",
          city: dbUser.city ?? "",
          subcity: dbUser.subcity ?? "",
          addressLine: dbUser.addressLine ?? "",
        }}
        email={dbUser.email}
      />

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-pine-950">Privacy</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-pine-900/65">
          <li>· Your address and phone are only shared with caregivers of confirmed bookings.</li>
          <li>· Your documents are visible only to you and Adera&rsquo;s verification team.</li>
          <li>· All moderation actions are logged for accountability.</li>
        </ul>
      </Card>
    </div>
  );
}
