import type { MetadataRoute } from "next";
import { GAMES } from "@/lib/rules";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...GAMES.map((g) => ({ url: `${SITE_URL}/play/${g.id}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 })),
    ...GAMES.map((g) => ({ url: `${SITE_URL}/how-to-play/${g.id}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/archive`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/premium`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/signup`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
