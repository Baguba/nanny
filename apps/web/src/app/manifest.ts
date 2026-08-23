import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Adera — Trusted care marketplace",
    short_name: "Adera",
    description:
      "Verified nannies and housemaids across Addis Ababa. Book securely in birr.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f2",
    theme_color: "#0d241c",
    icons: [],
  };
}
