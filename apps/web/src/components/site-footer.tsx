import Link from "next/link";
import { HeartHandshake } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-pine-900/10 bg-pine-950 text-cream-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cream-50 text-pine-950">
              <HeartHandshake className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="font-display text-xl font-semibold">Adera</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-cream-100/60">
            Trusted care for Ethiopian homes. Verified nannies and housemaids, secure birr payments,
            and a real safety team.
          </p>
          <p className="mt-4 text-xs text-cream-100/40">አደራ · Addis Ababa, Ethiopia</p>
        </div>
        <FooterCol
          title="Families"
          links={[
            ["Find a nanny", "/search?type=NANNY"],
            ["Find a housemaid", "/search?type=HOUSEMAID"],
            ["Post a job", "/dashboard/jobs"],
            ["How it works", "/faq"],
          ]}
        />
        <FooterCol
          title="Caregivers"
          links={[
            ["Become a caregiver", "/become-a-caregiver"],
            ["Browse job posts", "/search"],
            ["Verification guide", "/safety"],
          ]}
        />
        <FooterCol
          title="Company"
          links={[
            ["Trust & safety", "/safety"],
            ["FAQ", "/faq"],
            ["Contact", "mailto:support@adera.et"],
          ]}
        />
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-cream-100/40">
        © {new Date().getFullYear()} Adera Care Technologies. Payments processed in ETB.
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-cream-100/45">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href as never} className="text-cream-100/75 transition hover:text-cream-50">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
