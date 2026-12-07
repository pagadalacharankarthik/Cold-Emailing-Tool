import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://cold-emailing-tool-01.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/data", "/login", "/privacy", "/terms"],
        disallow: ["/dashboard", "/start", "/people", "/email", "/tracker", "/explore", "/settings", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
