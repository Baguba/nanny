import type { MetadataRoute } from "next";
import { prisma } from "@adera/database";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const statics: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/become-a-caregiver`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/safety`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const caregivers = await prisma.caregiverProfile.findMany({
      where: { verification: "VERIFIED" },
      select: { slug: true, verifiedAt: true },
      take: 500,
    });
    return [
      ...statics,
      ...caregivers.map((c) => ({
        url: `${base}/caregivers/${c.slug}`,
        lastModified: c.verifiedAt ?? undefined,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    return statics;
  }
}
