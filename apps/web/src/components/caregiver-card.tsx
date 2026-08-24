import Link from "next/link";
import { MapPin } from "lucide-react";
import { Avatar, Badge, Card, Stars, VerifiedTick } from "@adera/ui/primitives";
import { formatETB } from "@/lib/utils";

export interface CaregiverCardData {
  userId?: string;
  slug: string;
  name: string;
  tagline: string | null;
  serviceTypes: readonly string[];
  subcity: string | null;
  rateCents: number;
  yearsExperience: number;
  ratingAvg: number;
  ratingCount: number;
  completedBookings?: number;
  languages?: readonly string[];
  skills?: readonly string[];
  avatarKey: string | null;
}

export function CaregiverCard({ c }: { c: CaregiverCardData }) {
  return (
    <Link href={`/caregivers/${c.slug}`} className="group block">
      <Card className="h-full overflow-hidden p-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lg group-hover:shadow-pine-950/8">
        <div className="flex items-start gap-4 p-5">
          <Avatar name={c.name} src={c.avatarKey} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate font-display text-lg font-semibold text-pine-950">{c.name}</h3>
              <VerifiedTick />
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[13px] text-pine-900/55">
              {c.subcity && (
                <>
                  <MapPin className="h-3.5 w-3.5" /> {c.subcity}, Addis Ababa ·
                </>
              )}{" "}
              {c.yearsExperience}+ yrs
            </p>
            <p className="mt-2 line-clamp-2 break-words text-sm leading-relaxed text-pine-900/70">
              {c.tagline ?? "Trusted caregiver on Adera."}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.serviceTypes.map((t) => (
                <Badge key={t}>{t === "NANNY" ? "Nanny" : "Housemaid"}</Badge>
              ))}
              {typeof c.ratingAvg === "number" && c.ratingCount > 0 && (
                <span className="ml-auto"><Stars value={c.ratingAvg} count={c.ratingCount} /></span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-pine-900/8 bg-cream-100/50 px-5 py-3">
          <span className="text-sm text-pine-900/60">
            {c.completedBookings ? `${c.completedBookings} sessions completed` : "New on Adera"}
          </span>
          <span className="font-display text-xl font-semibold text-pine-950">
            {formatETB(c.rateCents)}
            <span className="text-xs font-normal text-pine-900/50">/hr</span>
          </span>
        </div>
      </Card>
    </Link>
  );
}
