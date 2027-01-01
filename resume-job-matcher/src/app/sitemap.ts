import type { MetadataRoute } from "next";
import { categories } from "@/lib/career-categories";
export default function sitemap():MetadataRoute.Sitemap {
  return ["/","/jobs","/market"].map(p=>({url:"https://rolviora.vercel.app"+p}))
    .concat(categories.map(c=>({url:"https://rolviora.vercel.app/careers/"+c.slug})));
}
