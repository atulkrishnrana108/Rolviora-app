import type { MetadataRoute } from "next";
export default function robots():MetadataRoute.Robots {
  return {rules:{userAgent:"*",allow:"/careers/",disallow:["/account","/api/","/saved","/history","/results/","/career","/skill-proof","/employers","/review-jobs"]},sitemap:"https://rolviora.vercel.app/sitemap.xml"};
}
