import Link from "next/link";
import { bofuLongtailPages } from "../lib/bofuLongtail";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-4xl font-bold">Know your fees. Know your profit.</h1>
      <p className="my-6 text-slate-600">Clear payment processing rates and calculators for online sellers.</p>
      <div className="flex flex-wrap gap-6">
        <Link className="font-semibold text-indigo-700 underline" href="/fees/stripe">
          Explore Stripe fees →
        </Link>
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-refund-fee">
          TikTok Shop refund fee &amp; return shipping →
        </Link>
        <Link className="font-semibold text-indigo-700 underline" href="/eu-ddp-customs-vat-profit-impact/">
          EU DDP customs &amp; VAT profit impact →
        </Link>
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-shipping-fees/">
          TikTok Shop shipping fees →
        </Link>
      </div>
      <section className="mt-12 rounded-2xl border bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">TikTok Shop Seller Fee &amp; Margin Guides</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {bofuLongtailPages.map((page) => (
            <Link
              key={page.slug}
              href={page.path}
              className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50"
            >
              <div className="font-semibold text-indigo-700">{page.shortTitle} →</div>
              <p className="mt-1 text-xs text-slate-600">{page.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
