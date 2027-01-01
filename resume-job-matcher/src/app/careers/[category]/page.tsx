import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, categoryGuides } from "@/lib/career-categories";
type Props = { params: Promise<{category:string}> };
export function generateStaticParams() { return categories.map(c => ({category:c.slug})); }
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {category}=await params; const item=categories.find(c=>c.slug===category);
  if (!item) return {title:"Category not found",robots:{index:false}};
  return {title:item.title+" | Rolviora",description:item.description,alternates:{canonical:"https://rolviora.vercel.app/careers/"+item.slug}};
}
export default async function Category({params}:Props) {
  const {category}=await params; const c=categories.find(c=>c.slug===category); if(!c) notFound();
  const guide=categoryGuides[c.slug];
  return <main className="mx-auto max-w-4xl px-5 py-12">
    <Link href="/" className="font-semibold text-indigo-700">Rolviora</Link>
    <h1 className="mt-5 text-4xl font-extrabold">{c.title}</h1><p className="mt-3 text-lg">{c.description}</p>
    <p className="mt-4">Explore role requirements, compare skills and check each employer’s location rules before applying.</p>
    <Link className="mt-6 inline-block rounded-full bg-indigo-700 px-5 py-3 font-bold text-white" href={'/jobs?q='+encodeURIComponent(c.query)+'&workplace=Remote'}>Sign in to explore matching jobs</Link>
    <section className="mt-8 space-y-3">
      <h2 className="text-xl font-bold">Roles and preparation</h2>
      <p><strong>Example roles</strong> · {guide.roles}</p>
      <p><strong>Skills to explore</strong> · {guide.skills}</p>
      <p><strong>Portfolio tip</strong> · {guide.prepare}</p>
      <p>Remote roles may still have country, time zone or work authorization requirements. Check the original listing before applying.</p>
    </section>
    <h2 className="mt-10 text-xl font-bold">Explore other categories</h2>
    <ul className="mt-3 space-y-2">{categories.filter(x=>x.slug!==c.slug).map(x=><li key={x.slug}><Link className="text-indigo-700 underline" href={'/careers/'+x.slug}>{x.title}</Link></li>)}</ul>
  </main>;
}
