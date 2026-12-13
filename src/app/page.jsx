import {
  ArrowUpRight01Icon,
  CodeIcon,
  Download01Icon,
  GlobeIcon,
  Mail01Icon,
  Notification01Icon,
  ShieldCheckIcon,
  UserGroupIcon,
  WorkflowCircle01Icon,
  WorkHistoryIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import Link from "next/link";
import { preconnect, preload } from "react-dom";

import { PostCard } from "@/components/blog/post-card";
import AskAi from "@/components/landing/ask-ai";
import { ConnectAiButton } from "@/components/landing/connect-ai-button";
import FAQAccordion from "@/components/landing/faq-accordion";
import FinalCta from "@/components/landing/final-cta";
import GitHubMark from "@/components/landing/github-mark";
import { HeroVideo } from "@/components/landing/hero-video";
import IntegrationsShowcase from "@/components/landing/integrations-showcase";
import ModeShowcase from "@/components/landing/mode-showcase";
import Pricing from "@/components/landing/pricing";
import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import TemplateCards from "@/components/landing/template-cards";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { WAITLYZE_PRICING } from "@/lib/billing/pricing.mjs";
import { getPosts, getReadingMinutes } from "@/lib/blog-source";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site-metadata";
import { listTemplates } from "@/lib/templates/catalog.mjs";

import "./landing.css";

export const revalidate = 21600;

export const metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  verification: {
    other: {
      "allmcps-verification":
        "allmcps-site-verification=waitlyze-mcp:3ecc974d-f33b-4534-b102-205423f7bc9d",
    },
  },
  alternates: {
    canonical: "/",
    types: { "text/markdown": [{ url: "/index.md", title: "Markdown for AI agents" }] },
  },
  openGraph: { type: "website", url: "/", title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
};

const github = "https://github.com/FALAK097/waitlyze";
const faqs = [
  [
    "Can I import an existing form?",
    "Yes. Choose New project, then Import. Bring questions from Google Forms, Typeform, Tally, Jotform, Youform or Fillout. Preview the draft before publishing. Responses stay in the original app.",
  ],
  [
    "Who is Waitlyze for?",
    "Waitlyze is for SaaS and startup founders collecting an audience before launch. Use a hosted page, an embed, or the server-side API to collect signups, track referrals with optional email confirmation, send launch updates through your own sender, and measure acquisition. It is not designed for restaurant queues or appointment scheduling.",
  ],
  [
    "Does Waitlyze automatically deliver referral rewards?",
    "No. Waitlyze tracks referrals, points, queue positions, and reward eligibility. With double opt-in enabled, referred signups must confirm their email before referral credit counts. Your team handles delivery of early access, discounts, or physical rewards.",
  ],
  [
    "Is Waitlyze free?",
    `Yes. Each Free workspace includes 1 waitlist, 3 forms, all 18 field types, conditional logic, and up to 500 visible responses per UTC calendar month with unlimited response collection (extra entries stay safely saved and never cut off). Pro is ${WAITLYZE_PRICING.pro.monthly.formatted} per month or ${WAITLYZE_PRICING.pro.annual.formatted} per year flat per workspace with unlimited workspaces, waitlists, forms, visible & exportable responses, members, partial saves, custom domains, and branding removal.`,
  ],
  [
    "Can I build conversational forms and surveys alongside waitlists?",
    "Yes. Every workspace manages both Waitlists (/w/slug) and Forms (/f/slug). Switch cleanly between Typeform-style one-question-at-a-time forms, multi-step wizards, classic forms, and full launch landing pages with 18 field types, branching ending screens, and Form Insights.",
  ],
  [
    "What happens after 500 responses in a month on Free?",
    "Your forms and waitlists stay open and continue saving every submission. Free displays and exports the first 500 responses per calendar month (UTC); hidden responses remain stored and unlock immediately if you upgrade to Pro.",
  ],
  [
    "Will prices change by country?",
    "Where available, the pricing page shows Dodo Payments' country-adjusted price in your local currency. Taxes are calculated at checkout, and the final total is confirmed before payment.",
  ],
  [
    "Do I need a website?",
    "No. Publish a hosted waitlist (/w/slug) or form (/f/slug) link, or embed your project anywhere using inline, popup modal, side drawer, floating button, or existing HTML form capture.",
  ],
  [
    "How do referrals work?",
    "When referral sharing is enabled, eligible subscribers receive a personal link. With double opt-in enabled, referred signups must confirm their email before referral credit counts.",
  ],
  [
    "Can I email my subscribers and send form receipts?",
    "Yes. Email templates, respondent confirmation receipts, broadcasts, and automations are available on Free. Connect and verify your own email sender; marketing messages go only to verified subscribers who explicitly opted in.",
  ],
  [
    "Can I edit a published page or form?",
    "Yes. Changes save as drafts. Your live page stays unchanged until you publish again, and you can roll back to an earlier published revision.",
  ],
  [
    "Can I export my responses and audience?",
    "Yes. Filter responses by verification state, partial draft status, qualification score, or source, toggle custom question columns, and export dynamic CSVs anytime.",
  ],
  [
    "What does analytics show?",
    "Waitlists track visitors, verified signups, K-factor, and UTM attribution. Forms add Form Insights with question completion funnels, choice splits, Net Promoter Score segments, rating histograms, and lead tags.",
  ],
  [
    "Can my team work together?",
    "Yes, with Pro. Invite unlimited teammates to your workspace and assign permissions across page building, responses, and broadcasts. Free includes one member per workspace.",
  ],
  [
    "Can I use my own domain?",
    "Yes. Pro includes custom domains with automatic HTTPS alongside your fallback Waitlyze URL.",
  ],
  [
    "Do I need a separate email service?",
    "Connect and verify your own email sender for subscriber email and respondent receipts. Email templates, broadcasts, and automations are available on Free; Waitlyze handles account notices and workspace invitations separately.",
  ],
  [
    "Which apps can I connect to Waitlyze?",
    "Connect Slack, Discord, Google Sheets, Notion, Airtable, HubSpot, Mailchimp, and other apps from Settings → Integrations, or use signed webhooks and our MCP server.",
  ],
  [
    "How do I protect my waitlists and forms from bots?",
    "You can enable Cloudflare Turnstile per project, restrict allowed/blocked email domains or countries, and gate referral credit behind email confirmation and eligibility checks.",
  ],
  [
    "Can I collect submissions through my own HTML form or API?",
    "Yes. Wrap any existing HTML form with WaitlyzeEmbed.wrapForm, embed inline/modal/drawer/FAB widgets, or POST directly via our REST API.",
  ],
  [
    "Can I cancel Pro or get a refund?",
    "You can cancel renewal from workspace Billing at any time and keep Pro through the paid period. Payments are non-refundable except where applicable law requires otherwise. See the Refund Policy in the footer.",
  ],
];

const moreFeatures = [
  {
    icon: Mail01Icon,
    title: "Automated welcome & milestone emails",
    copy: "Connect your own email sender for confirmations, cohort broadcasts, and automated sequences.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Turnstile & velocity fraud protection",
    copy: "Block bot bursts with Cloudflare Turnstile, IP-velocity limits and verified-only referral credit.",
  },
  {
    icon: WorkflowCircle01Icon,
    title: "Signed webhooks & retry outbox",
    copy: "Stream real-time signup and referral events to your stack with delivery logs and one-click retries.",
  },
  {
    icon: Download01Icon,
    title: "Transparent referral point ledger",
    copy: "Every qualifying share is recorded in an auditable ledger with masked public leaderboards and CSV export.",
  },
  {
    icon: GlobeIcon,
    title: "Hosted page, embed or custom domain",
    copy: "Launch on a Waitlyze-hosted URL, connect your domain, or drop embeddable forms and counters onto your site.",
  },
  {
    icon: WorkHistoryIcon,
    title: "Drafts, revisions & instant rollback",
    copy: "Edit safely in private drafts, pause signups anytime and roll back to any previously published revision.",
  },
  {
    icon: UserGroupIcon,
    title: "Role-based workspace collaboration",
    copy: "Invite teammates with granular permissions across page editing, subscriber management and broadcasts.",
  },
  {
    icon: CodeIcon,
    title: "Server-side Signup API",
    copy: "Collect signups from your own custom frontend using scoped server-side API keys alongside hosted pages.",
  },
  {
    icon: Notification01Icon,
    title: "App integrations",
    copy: "Connect Slack, Discord, Google Sheets, HubSpot, Notion, Airtable, and Linear globally with one-click OAuth and event triggers.",
  },
];

/**
 * Renders a styled internal link with an upward-right arrow icon.
 */
function TextLink({ href, children }) {
  return (
    <Link className="wl-text-link" href={href}>
      {children}
      <HugeiconsIcon icon={ArrowUpRight01Icon} size={17} aria-hidden="true" />
    </Link>
  );
}

// Published marketing media is independent of user-upload storage configuration.
const ASSET_BASE = "https://assets.waitlyze.com";
const ASSET_VER = "v=4";
const LAUNCH_ASSET_BASE = `${ASSET_BASE}/launch`;

/** Renders a framed product screenshot. */
function ProductFrame({ src, alt, tone = "mint", hero = false }) {
  return (
    <div className={`wl-product-frame wl-frame-${tone} ${hero ? "wl-product-frame-hero" : ""}`}>
      <div className="wl-product-window">
        <Image
          src={src}
          alt={alt}
          width={1120}
          height={875}
          sizes={hero ? "(max-width: 1152px) 100vw, 1088px" : "(max-width: 720px) 100vw, 540px"}
          priority={hero}
        />
      </div>
    </div>
  );
}

const featureCards = [
  {
    title: "Waitlists, conversational forms, and visual pages in one studio",
    copy: "Publish Typeform-style one-question flows, multi-step intake wizards, or full viral launch pages with 18 question types and branching endings.",
    image: `${ASSET_BASE}/showcase-builder-4k.png?${ASSET_VER}`,
    alt: "Waitlyze visual page and form builder showing blocks, live Nova Studio canvas preview, and section properties",
    tone: "mint",
  },
  {
    title: "Responses, file uploads, lead scoring & fraud review",
    copy: "Collect unlimited submissions even on Free (500 visible/month), filter by tag or score, review referrals, and export dynamic custom-question CSVs.",
    image: `${ASSET_BASE}/showcase-subscribers-4k.png?${ASSET_VER}`,
    alt: "Waitlyze signups and form responses manager displaying verified entries, qualification tags, devices, and referral points",
    tone: "blue",
  },
  {
    title: "Respondent receipts, broadcasts & automated sequences",
    copy: "Send confirmation links, custom receipts, release waves, and automated sequences to opted-in subscribers through your connected email sender.",
    image: `${ASSET_BASE}/showcase-emails-4k.png?${ASSET_VER}`,
    alt: "Waitlyze email broadcast composer showing cohort rollout draft and completed campaign history",
    tone: "sand",
  },
  {
    title: "Form Insights, NPS scoring & K-factor analytics",
    copy: "Inspect question completion funnels, choice splits, Net Promoter Score segments, referral share rates, and UTM channel breakdown live.",
    image: `${ASSET_BASE}/showcase-analytics-4k.png?${ASSET_VER}`,
    alt: "Waitlyze analytics dashboard with visitor-to-signup conversion, Form Insights, K-factor, and 30-day chart",
    tone: "blue",
  },
  {
    title: "Referral campaign, conditional routing & queue jumps",
    copy: "Turn advocates into referrers with personal share links, queue positions, and conditional VIP ending screens without switching tools.",
    image: `${ASSET_BASE}/showcase-referral-4k.png?${ASSET_VER}`,
    alt: "Waitlyze post-signup referral screen showing live queue position, earned points, and personal share link",
    tone: "mint",
  },
];

const steps = [
  {
    number: "01",
    title: "Design your launch page",
    copy: "Start from a high-converting template and tailor every block in the visual builder. Configure custom fields, brand styling, and confirmation states before publishing.",
    href: "/docs/page-builder",
    link: "Explore the page builder",
    image: `${ASSET_BASE}/showcase-design-4k.png?${ASSET_VER}`,
    alt: "Waitlyze visual builder showing starter templates, live Nova Studio canvas preview, and brand typography and styling tokens",
    tone: "mint",
  },
  {
    number: "02",
    title: "Publish anywhere in one click",
    copy: "Go live on a Waitlyze-hosted page, connect your custom domain, embed the widget on your existing site, or submit signups through our server-side API.",
    href: "/docs/embed",
    link: "See publishing options",
    image: `${ASSET_BASE}/showcase-publish-4k.png?${ASSET_VER}`,
    alt: "Waitlyze publish and share workspace showing hosted page, website embed snippet, server-side API, custom domain, and SEO options",
    tone: "sand",
  },
  {
    number: "03",
    title: "Track referrals and queue positions",
    copy: "Eligible subscribers can see their queue position, point balance, and personal referral link. Enable double opt-in to require email confirmation before referral credit counts; velocity checks also help flag abuse.",
    href: "/docs/referrals",
    link: "How referrals work",
    image: `${ASSET_BASE}/showcase-referrals-analytics-4k.png?${ASSET_VER}`,
    alt: "Waitlyze global audience map and referrals breakdown showing organic vs referred signups and top referrers leaderboard",
    tone: "blue",
  },
  {
    number: "04",
    title: "Track attribution & roll out cohorts",
    copy: "See which channels and referrers drive verified signups, then invite top supporters in waves using targeted email broadcasts or CSV exports.",
    href: "/docs/analytics",
    link: "Explore analytics",
    image: `${ASSET_BASE}/showcase-attribution-4k.png?${ASSET_VER}`,
    alt: "Waitlyze conversion funnel, acquisition channel breakdown, and visitor device analytics",
    tone: "mint",
  },
];

/**
 * Renders the public Waitlyze marketing landing page.
 */
export default async function LandingPage() {
  const heroPosterUrl = `${LAUNCH_ASSET_BASE}/waitlyze-launch-cbda091bb109.webp`;
  // The poster and showcase assets are fetched as regular no-cors images, so the
  // preconnect must not request CORS credentials mode — a crossorigin preconnect
  // opens a connection that image fetches cannot reuse, costing an extra
  // DNS+TLS round trip on the LCP poster.
  preconnect(ASSET_BASE);
  preload(heroPosterUrl, { as: "image", fetchPriority: "high" });

  const featuredTemplates = listTemplates().filter((template) =>
    ["saas", "form-beta-application", "form-nps-feedback"].includes(template.id),
  );
  const latestPosts = getPosts().slice(0, 3);
  const minutes = new Map(
    await Promise.all(latestPosts.map(async (post) => [post.url, await getReadingMinutes(post)])),
  );

  return (
    <PublicShell>
      <SiteStructuredData faqs={faqs} />
      <main id="main-content" className="wl-landing wl-root">
        <section id="hero" className="wl-hero" aria-labelledby="hero-title">
          <div className="wl-hero-copy">
            <a className="wl-source-pill" href={github} target="_blank" rel="noopener noreferrer">
              <span>
                <GitHubMark /> On GitHub
              </span>
              <span>See how Waitlyze is built</span>
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} aria-hidden="true" />
            </a>
            <h1 id="hero-title">Waitlists and conversational forms in one calm workspace.</h1>
            <p className="wl-hero-lede">
              Launch a branded viral waitlist, ship Typeform-style forms and NPS surveys with
              conditional logic, collect unlimited responses (500/month visible free, $15/mo Pro
              unlimited), and trigger emails or integrations from one open-source platform.
            </p>
            <div className="wl-hero-actions">
              <SignupButton className="wl-hero-primary">
                Start free (1 waitlist + 3 forms)
              </SignupButton>
              <Link className="wl-source-pill" href="/demo">
                <span>Try interactive demo</span>
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} aria-hidden="true" />
              </Link>
              <ConnectAiButton />
            </div>
            <p className="wl-assurance">
              Free forever: 1 waitlist, 3 forms, 500 visible responses/mo. No credit card required.
            </p>
          </div>
          <HeroVideo
            poster={`${LAUNCH_ASSET_BASE}/waitlyze-launch-cbda091bb109.webp`}
            src={`${LAUNCH_ASSET_BASE}/waitlyze-launch-20c3621c1a04.mp4`}
            captionsSrc="/videos/waitlyze-launch.en.vtt"
          />
        </section>

        <ModeShowcase />

        <section id="features" className="wl-section wl-features" aria-labelledby="features-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">ONE WORKSPACE · TWO ENGINES</p>
            <h2 id="features-title">Everything you need for waitlists, forms, and insights.</h2>
            <p>
              Replace expensive form tiers and standalone waitlist scripts with one{" "}
              <Link href="/form-builder" className="underline underline-offset-4">
                conversational form builder
              </Link>{" "}
              and{" "}
              <Link href="/waitlist-software" className="underline underline-offset-4">
                referral waitlist platform
              </Link>
              .
            </p>
          </div>
          <div className="wl-feature-grid">
            {featureCards.map((feature, index) => (
              <article
                className={`wl-feature-card ${index < 2 ? "wl-feature-wide" : ""}`}
                key={feature.title}
              >
                <ProductFrame src={feature.image} alt={feature.alt} tone={feature.tone} />
                <h3>{feature.title}</h3>
                <p>{feature.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="steps" className="wl-section wl-steps" aria-labelledby="steps-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">HOW IT WORKS</p>
            <h2 id="steps-title">From an idea to an audience.</h2>
            <p>Four steps from your first page to a clearer picture of your audience.</p>
          </div>
          <div className="wl-step-list">
            {steps.map((step, index) => (
              <article
                className={`wl-step ${index % 2 ? "wl-step-reverse" : ""}`}
                key={step.number}
              >
                <div className="wl-step-copy">
                  <span className="wl-step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                  <TextLink href={step.href}>{step.link}</TextLink>
                </div>
                <ProductFrame src={step.image} alt={step.alt} tone={step.tone} />
              </article>
            ))}
          </div>
        </section>

        <section className="wl-section wl-more-features" aria-labelledby="more-features-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">THE DETAILS MATTER</p>
            <h2 id="more-features-title">More than a form and a counter.</h2>
            <p>Practical tools for the parts of a launch that happen after someone joins.</p>
          </div>
          <div className="wl-more-grid">
            {moreFeatures.map(({ icon, title, copy }) => (
              <article className="wl-more-item" key={title}>
                <HugeiconsIcon icon={icon} size={22} strokeWidth={1.6} aria-hidden="true" />
                <div className="wl-more-content">
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="integrations" className="wl-section" aria-labelledby="integrations-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">INTEGRATIONS</p>
            <h2 id="integrations-title">Connected to the tools you launch with.</h2>
            <p>
              Connect the tools your team already uses, send signed events to your workflows, and
              search a broad app catalog from one integrations page.
            </p>
          </div>
          <IntegrationsShowcase compact />
        </section>

        <section
          id="templates"
          className="wl-section wl-templates"
          aria-labelledby="templates-title"
        >
          <div className="wl-section-heading wl-heading-with-link">
            <div>
              <p className="wl-eyebrow">START WITH A TEMPLATE</p>
              <h2 id="templates-title">A good place to begin.</h2>
              <p>Choose a starting point. Make it unmistakably yours.</p>
            </div>
            <TextLink href="/templates">Explore all templates</TextLink>
          </div>
          <TemplateCards templates={featuredTemplates} />
        </section>

        <Pricing />

        <AskAi />

        <section id="faq" className="wl-section wl-faq" aria-labelledby="faq-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">FAQS</p>
            <h2 id="faq-title">Good questions, answered.</h2>
            <p>
              Want the details? <Link href="/docs">Read the docs</Link>.
            </p>
          </div>
          <FAQAccordion items={faqs} />
        </section>

        {latestPosts.length > 0 && (
          <section className="wl-section wl-blog" aria-labelledby="blog-title">
            <div className="wl-section-heading wl-heading-with-link">
              <div>
                <p className="wl-eyebrow">FROM THE BLOG</p>
                <h2 id="blog-title">Ideas for the road ahead.</h2>
                <p>Practical notes on growing a launch audience.</p>
              </div>
              <TextLink href="/blog">Read the blog</TextLink>
            </div>
            <div className="wl-blog-grid">
              {latestPosts.map((post) => (
                <PostCard
                  key={post.url}
                  post={post}
                  minutes={minutes.get(post.url)}
                  headingAs="h3"
                  compact
                />
              ))}
            </div>
          </section>
        )}

        <section className="wl-section wl-about" aria-labelledby="about-title">
          <div className="wl-about-title">
            <p className="wl-eyebrow">FROM THE BUILDER</p>
            <h2 id="about-title">Building in the open.</h2>
            <p>Follow along, ask a question or look through the code.</p>
          </div>
          <div className="wl-about-copy">
            <p>
              Waitlyze is an open-source project built by <strong>Falak Gala</strong>. You can read
              the docs, review the code and follow what changes in the changelog.
            </p>
            <p>
              Have a question, spotted a rough edge, or want to see how something works? You can
              reach me.
            </p>
            <div className="wl-about-links">
              <a href="mailto:support@waitlyze.com">
                Say hello <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
              </a>
              <a href={github} target="_blank" rel="noopener noreferrer">
                View the source{" "}
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
              </a>
              <Link href="/docs/changelog">
                View changelog{" "}
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <div className="wl-final-wrap">
          <FinalCta />
        </div>
      </main>
    </PublicShell>
  );
}
