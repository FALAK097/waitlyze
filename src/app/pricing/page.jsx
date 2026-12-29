import Link from "next/link";

import Pricing from "@/components/landing/pricing";
import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { WAITLYZE_PRICING } from "@/lib/billing/pricing.mjs";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Waitlyze Pricing: Free & Pro Plans | Waitlyze" },
  description: `Start free with 1 waitlist, 3 forms, all 18 field types, conditional logic, and 500 visible responses per month (unlimited collection). Pro unlocks unlimited projects, responses, members, partial saves, and custom domains for $15/mo.`,
  alternates: {
    canonical: "/pricing",
    types: { "text/markdown": [{ url: "/pricing.md", title: "Waitlyze pricing in Markdown" }] },
  },
  openGraph: {
    type: "website",
    url: "/pricing",
    title: "Waitlyze Pricing: Two Clean Plans for Waitlists & Forms",
    description:
      "Free (1 waitlist, 3 forms, 500 visible responses/mo) and Pro ($15/mo or $119/yr unlimited). No per-response overage charges.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Waitlyze Pricing: Two Clean Plans for Waitlists & Forms",
    description:
      "Free (1 waitlist, 3 forms, 500 visible responses/mo) and Pro ($15/mo or $119/yr unlimited). No per-response overage charges.",
    images: ["/opengraph-image"],
  },
};

const pricingFaqs = [
  [
    "How much does Waitlyze cost?",
    `Waitlyze has two clear plans. Free costs $0 forever and includes 1 workspace, 1 waitlist, 3 forms, all 18 field types, conditional logic, and 500 visible responses per calendar month (UTC) with unlimited response collection. Pro costs ${WAITLYZE_PRICING.pro.monthly.formatted} per month or ${WAITLYZE_PRICING.pro.annual.formatted} per year in USD (flat per workspace) and unlocks unlimited waitlists, forms, visible & exportable responses, team members, 50 MB file uploads, partial submission capture, custom domains, and branding removal.`,
  ],
  [
    "What happens after 500 responses in a month on Free?",
    "Your form or waitlist NEVER shuts off or drops a submission. Free displays and exports your first 500 responses each UTC calendar month. Response #501 and beyond stay saved and unlock when you upgrade to Pro. At the start of the next UTC month, a fresh allowance applies to new responses; previously hidden responses remain locked on Free.",
  ],
  [
    "Does Waitlyze charge per response or per seat like Typeform or Jotform?",
    "No. Pro is $15/month or $119/year flat per workspace. There are zero per-response overage penalties and zero per-seat charges — invite unlimited team members and collect unlimited submissions.",
  ],
  [
    "Do I need a separate email provider?",
    "Only if you want to send subscriber emails (verification links, receipts, broadcasts, or automations) from Waitlyze. Connect and verify your own Resend domain in Settings -> Integrations on Free or Pro.",
  ],
  [
    "Can I cancel Pro anytime?",
    "Yes. Cancel renewal from workspace Billing and keep Pro through the current paid period. Payments are non-refundable except where applicable law requires otherwise.",
  ],
];

const planFit = [
  {
    title: "Choose Free to launch & collect",
    copy: "Start with 1 referral waitlist and 3 conversational or classic forms, all 18 question types, logic rules, embeds, and 500 visible responses every month—without ever losing extra entries.",
  },
  {
    title: "Choose Pro to scale without metering",
    copy: "Built for teams running multiple launches, customer surveys, and intake flows who want unlimited projects, full response history, partial draft capture, custom domains, and unbranded embeds for $15/mo flat.",
  },
  {
    title: "No per-response surprises",
    copy: "If a Product Hunt launch or viral survey brings 10,000 responses overnight, your bill stays $15/mo (or $119/yr)—never a forced jump to a $99+ enterprise tier.",
  },
];

export default function PricingPage() {
  return (
    <PublicShell>
      <SiteStructuredData faqs={pricingFaqs} />
      <main id="main-content" className="wl-landing wl-root">
        <section
          className="public-container pt-10 pb-2 md:pt-14"
          aria-labelledby="pricing-page-title"
        >
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">PRICING FOR WAITLISTS & FORMS</p>
            <h1
              id="pricing-page-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Two transparent plans. Zero per-response taxes.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Start free with 1 waitlist, 3 forms, and 500 visible responses every month (unlimited
              collection). Upgrade to Pro at $15/mo or $119/yr for unlimited projects, visible
              responses, members, partial saves, and custom domains.
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-product-text-secondary">
              In short: choose Free to validate one launch, and choose Pro when you need unlimited
              projects, full response access, or custom domains.{" "}
              <Link className="text-product-text font-semibold" href="#pricing-at-a-glance-title">
                Compare the two plans below.
              </Link>
            </p>
            <p className="mt-4 text-sm text-product-text-secondary">
              <strong>Pricing last reviewed:</strong> December 25, 2026. Prices are in USD; country
              adjustments and applicable taxes appear at checkout.
            </p>
          </div>
        </section>

        <section className="wl-section pt-4" aria-labelledby="pricing-at-a-glance-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">PLAIN-TEXT PRICE SUMMARY</p>
            <h2 id="pricing-at-a-glance-title">How much does Waitlyze cost?</h2>
            <p>
              Waitlyze has two plans: Free costs $0, and Pro costs $15 per month or $119 per year
              per workspace. There are no per-response overage charges or per-seat fees.
            </p>
          </div>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-product-border-subtle bg-product-bg-surface">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">Waitlyze pricing plans and limits</caption>
              <thead>
                <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                  <th scope="col" className="px-5 py-3.5 font-semibold">
                    Plan
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">
                    Price
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">
                    What is included
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">
                    Main limit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-product-border-subtle">
                <tr>
                  <th scope="row" className="px-5 py-3.5 font-semibold">
                    Free
                  </th>
                  <td className="px-5 py-3.5">$0 forever</td>
                  <td className="px-5 py-3.5">
                    1 workspace, 1 waitlist, 3 forms, all 18 field types, logic, analytics, API, and
                    email tools with your own sender
                  </td>
                  <td className="px-5 py-3.5">
                    500 visible responses per UTC calendar month; collection continues
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3.5 font-semibold">
                    Pro
                  </th>
                  <td className="px-5 py-3.5">$15/month or $119/year</td>
                  <td className="px-5 py-3.5">
                    Unlimited workspaces, waitlists, forms, responses, members, custom domains, and
                    branding removal
                  </td>
                  <td className="px-5 py-3.5">
                    Your own verified email sender is still required for subscriber email
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <Pricing />

        <section className="wl-section" aria-labelledby="plan-fit-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">CHOOSE BY WHAT YOU NEED</p>
            <h2 id="plan-fit-title">Which plan fits?</h2>
            <p>The useful dividing line is how you plan to grow and operate the list.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {planFit.map((item) => (
              <article
                className="rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6"
                key={item.title}
              >
                <h3 className="text-xl tracking-tight">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-product-text-secondary">
                  {item.copy}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="wl-section pt-0" aria-labelledby="cost-anchor-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">SIDE-BY-SIDE COST ANCHOR</p>
            <h2 id="cost-anchor-title">Flat workspace pricing vs. per-response tiers.</h2>
          </div>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-product-border-subtle bg-product-bg-surface">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                  <th className="px-5 py-3.5 font-semibold">Platform</th>
                  <th className="px-5 py-3.5 font-semibold">Free plan cap</th>
                  <th className="px-5 py-3.5 font-semibold">10,000 responses / mo</th>
                  <th className="px-5 py-3.5 font-semibold">Waitlists + Referrals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-product-border-subtle">
                <tr className="bg-product-accent-solid/15 font-medium">
                  <td className="px-5 py-3.5 font-semibold">Waitlyze Pro</td>
                  <td className="px-5 py-3.5">500 visible / mo (unlimited collected)</td>
                  <td className="px-5 py-3.5 font-semibold">$15 / mo (or $119 / yr)</td>
                  <td className="px-5 py-3.5">Built-in</td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5">Typeform</td>
                  <td className="px-5 py-3.5">10 responses / mo total</td>
                  <td className="px-5 py-3.5">$99 / mo Business plan</td>
                  <td className="px-5 py-3.5">No native waitlist referrals</td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5">Jotform</td>
                  <td className="px-5 py-3.5">100 submissions / mo</td>
                  <td className="px-5 py-3.5">$49–$129 / mo Silver / Gold</td>
                  <td className="px-5 py-3.5">No native waitlist referrals</td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5">Fillout</td>
                  <td className="px-5 py-3.5">1,000 responses / mo</td>
                  <td className="px-5 py-3.5">$19–$89 / mo tier upgrade</td>
                  <td className="px-5 py-3.5">No referral leaderboard</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="wl-section pt-0" aria-labelledby="pricing-details-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">BEFORE YOU BUY</p>
            <h2 id="pricing-details-title">What the price includes and excludes.</h2>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-lg">Included with Pro</h3>
              <ul className="mt-4 grid list-disc gap-2 pl-5 text-sm text-product-text-secondary">
                <li>Unlimited workspaces, waitlists, signup visibility, and workspace members</li>
                <li>One optional custom domain per waitlist and removal of Waitlyze branding</li>
                <li>
                  CSV export, API access, webhooks, analytics, and hosted or embedded signup forms
                  are also on Free
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg">Separate or usage-dependent</h3>
              <ul className="mt-4 grid list-disc gap-2 pl-5 text-sm text-product-text-secondary">
                <li>
                  Connect and verify your own email sender; provider charges and sending limits
                  apply
                </li>
                <li>You fulfill any referral rewards promised to subscribers</li>
                <li>Applicable taxes and any country-adjusted price appear at checkout</li>
                <li>Payments are non-refundable except where the law requires otherwise</li>
              </ul>
            </div>
          </div>
          <p className="mt-8 text-sm text-product-text-secondary">
            Need implementation detail? Read the <Link href="/docs">product documentation</Link>,
            review the <Link href="/compare">side-by-side comparison</Link>, or see the{" "}
            <Link href="/refund-policy">Refund Policy</Link>.
          </p>
        </section>

        <section className="wl-section wl-faq pt-0" aria-labelledby="pricing-faq-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">PRICING FAQ</p>
            <h2 id="pricing-faq-title">Questions before upgrading.</h2>
          </div>
          <dl className="grid max-w-3xl gap-8">
            {pricingFaqs.map(([question, answer]) => (
              <div key={question}>
                <dt className="font-product-display text-lg font-semibold">{question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-product-text-secondary">
                  {answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </PublicShell>
  );
}
