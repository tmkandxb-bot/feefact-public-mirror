import Link from "next/link";
import { bofuLongtailPages } from "../lib/bofuLongtail";

const platformCards = [
  {
    href: "/etsy-fee-calculator/",
    title: "Etsy fee calculator: what you keep per sale",
    summary: "Etsy listing, transaction and payment fees stacked into one take-home figure.",
  },
  {
    href: "/depop-fee-calculator/",
    title: "Depop fee calculator: US seller fees and payout",
    summary: "Depop commission and payment processing on a US sale, with the payout left after fees.",
  },
  {
    href: "/whatnot-fee-calculator/",
    title: "Whatnot fee calculator: commission and payout",
    summary: "Whatnot commission, processing and the seller payout on a live or marketplace sale.",
  },
  {
    href: "/poshmark-fee-calculator/",
    title: "Poshmark fee calculator: commission and earnings",
    summary: "Poshmark seller commission and what you earn after the platform fee.",
  },
  {
    href: "/mercari-fee-calculator/",
    title: "Mercari fee calculator: seller fees and payout",
    summary: "Mercari selling fees and the payout left after the platform take.",
  },
  {
    href: "/compare-marketplace-fees/",
    title: "Marketplace fee comparison across six platforms",
    summary: "One sale costed on TikTok Shop, Etsy, Depop, Whatnot, Poshmark and Mercari.",
  },
  {
    href: "/tiktok-shop-vs-amazon-fees/",
    title: "TikTok Shop vs Amazon seller fees",
    summary: "The same product costed on both platforms, fee by fee.",
  },
  {
    href: "/tiktok-shop-vs-etsy-fees/",
    title: "TikTok Shop vs Etsy seller fees",
    summary: "What each marketplace charges on the same kind of sale.",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-4xl font-bold">FeeFact seller fee and net profit calculators for TikTok Shop and more</h1>
      <p className="my-6 text-slate-600">Clear payment processing rates and calculators for online sellers.</p>
      <div className="flex flex-wrap gap-6">
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-refund-fee/">
          TikTok Shop refund administration fee →
        </Link>
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-return-shipping-who-pays/">
          Who pays the TikTok Shop return shipping label →
        </Link>
        <Link className="font-semibold text-indigo-700 underline" href="/eu-ddp-customs-vat-profit-impact/">
          EU DDP customs duty, VAT and profit impact →
        </Link>
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-shipping-fees/">
          TikTok Shop outbound shipping fees →
        </Link>
      </div>
      <section className="mt-12 rounded-2xl border bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Marketplace fee calculators for online sellers</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {platformCards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50"
            >
              <div className="font-semibold text-indigo-700">{card.title} →</div>
              <p className="mt-1 text-xs text-slate-600">{card.summary}</p>
            </Link>
          ))}
        </div>
      </section>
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
