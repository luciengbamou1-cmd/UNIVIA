import type { MetadataRoute } from "next";

const siteUrl = "https://univiaschool.vercel.app";

/** Only the public landing page is indexed; authenticated workspaces are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl + "/",
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
