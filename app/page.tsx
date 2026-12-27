import Link from "next/link";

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
    </main>
  );
}
