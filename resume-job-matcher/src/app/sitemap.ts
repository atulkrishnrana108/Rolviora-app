import type { MetadataRoute } from "next";
import { categories } from "@/lib/career-categories";
export default function sitemap():MetadataRoute.Sitemap {
  return categories.map(c=>({url:"https://rolviora.vercel.app/careers/"+c.slug}));
}
