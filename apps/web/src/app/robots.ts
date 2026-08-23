import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/search", "/caregivers", "/safety", "/faq", "/become-a-caregiver"],
        disallow: ["/dashboard", "/admin", "/onboarding", "/api", "/jobs/new"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
