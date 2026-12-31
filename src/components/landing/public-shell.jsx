import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

import { competitors } from "@/lib/comparison-data";
import { publicFontClasses } from "@/lib/public-fonts";
import { cn } from "@/lib/utils";

import CopyrightYear from "./copyright-year";
import GitHubMark from "./github-mark";
import Header from "./header";
import ListingBadges from "./listing-badges";
import PromoBanner from "./promo-banner";
import SystemStatusLink from "./system-status-link";
import Wordmark from "./wordmark";

export default function PublicShell({ children }) {
  return (
    <div
      className={cn(
        "min-h-screen max-w-full overflow-x-clip bg-product-bg-page font-product-sans text-base leading-relaxed text-product-text-primary antialiased selection:bg-product-accent-solid/40",
        publicFontClasses,
      )}
    >
      <a
        href="#main-content"
        className="fixed -top-24 left-4 z-100 rounded-md border border-product-text-primary bg-product-accent-solid px-5 py-3 text-product-accent-label hover:bg-product-accent-hover focus-visible:top-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
      >
        Skip to content
      </a>
      <PromoBanner variant="top" />
      <Header />
      {children}
      <footer className="bg-product-bg-page pt-12 pb-6 text-product-text-primary">
        <div className="public-container">
          <div className="relative grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:gap-8 lg:grid-cols-8">
            <div className="col-span-2 sm:col-span-3 lg:col-span-2">
              <Link
                href="/"
                aria-label="Waitlyze home"
                className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                <Wordmark />
              </Link>
              <p className="mt-5 max-w-52 text-caption leading-relaxed text-product-text-secondary">
                One calm builder for launch waitlists and conversational forms.
              </p>
            </div>
            <nav
              aria-label="Product"
              className="flex flex-col items-start gap-3 text-xs text-product-text-primary"
            >
              <span className="mb-2 flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Explore
              </span>
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Features
              </Link>
              <Link
                href="/use-cases"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Use cases
              </Link>
              <Link
                href="/templates"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Templates
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Pricing
              </Link>
            </nav>
            <nav
              aria-label="Free tools"
              className="flex flex-col items-start gap-3 text-xs text-product-text-primary"
            >
              <span className="mb-2 flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Free tools
              </span>
              {[
                { label: "Form cost calculator", href: "/tools/form-cost-calculator" },
                { label: "NPS calculator", href: "/tools/nps-calculator" },
                { label: "Form conversion grader", href: "/tools/form-conversion-grader" },
                { label: "Landing page grader", href: "/tools/waitlist-landing-page-grader" },
                { label: "Viral growth calculator", href: "/tools/viral-coefficient-calculator" },
                { label: "Waitlist benchmarks", href: "/research/waitlist-benchmarks" },
                { label: "All free tools", href: "/tools" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <nav
              aria-label="Alternatives"
              className="flex flex-col items-start gap-3 text-xs text-product-text-primary"
            >
              <span className="mb-2 flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Alternatives
              </span>
              {[
                { name: "Typeform", slug: "typeform" },
                { name: "Jotform", slug: "jotform" },
                { name: "Fillout", slug: "fillout" },
                { name: "Tally", slug: "tally" },
                { name: "Prefinery", slug: "prefinery" },
                { name: "GetWaitlist", slug: "getwaitlist" },
                { name: "Viral Loops", slug: "viral-loops" },
                { name: "KickoffLabs", slug: "kickofflabs" },
              ].map(({ name, slug }) => (
                <Link
                  key={slug}
                  href={`/alternatives/${slug}`}
                  title={`Waitlyze vs ${name}`}
                  className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
                >
                  vs {name}
                </Link>
              ))}
              <Link
                href="/alternatives"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                All alternatives ({competitors.length})
              </Link>
              <Link
                href="/compare/forms"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Compare form builders
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Compare waitlists
              </Link>
            </nav>
            <nav
              aria-label="Resources"
              className="flex flex-col items-start gap-3 text-xs text-product-text-primary"
            >
              <span className="mb-2 flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Resources
              </span>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Blog
              </Link>
              <Link
                href="/glossary"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Glossary
              </Link>
              <Link
                href="/rss.xml"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                RSS feed
              </Link>
              <Link
                href="/site-map"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Site map
              </Link>
              <Link
                href="/docs/changelog"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Release notes
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Developer docs
              </Link>
              <Link
                href="/agent-instructions.md"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                AI Agent instructions
              </Link>
              <Link
                href="/llms.txt"
                prefetch={false}
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                LLMs context
              </Link>
              <Link
                href="/openapi.json"
                prefetch={false}
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                OpenAPI spec
              </Link>
            </nav>
            <nav
              aria-label="Community"
              className="flex flex-col items-start gap-3 text-xs text-product-text-primary"
            >
              <span className="mb-2 flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Community
              </span>
              {[
                { label: "Feedback", href: "https://waitlyze.userjot.com/feedback" },
                { label: "Roadmap", href: "https://waitlyze.userjot.com/roadmap" },
                { label: "Changelog", href: "https://waitlyze.userjot.com/updates" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
                >
                  {item.label}
                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
                </a>
              ))}
            </nav>
            <nav
              aria-label="Company"
              className="flex flex-col items-start gap-3 text-xs text-product-text-primary"
            >
              <span className="mb-2 flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Company
              </span>
              {[
                { label: "Cogni", href: "https://cogni.morrowoodstudio.dev" },
                { label: "Pinloom", href: "https://pinloom.morrowoodstudio.dev" },
              ].map((product) => (
                <a
                  key={product.href}
                  href={product.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-product-success-text hover:text-product-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
                >
                  {product.label}
                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
                </a>
              ))}
              <a
                href="https://morrowoodstudio.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Morrowood Studio · design &amp; development
              </a>
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Privacy policy
              </Link>
              <Link
                href="/terms"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Terms of service
              </Link>
              <Link
                href="/refund-policy"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Refund policy
              </Link>
              <Link
                href="/support"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Support
              </Link>
              <a
                href="mailto:support@waitlyze.com"
                className="inline-flex items-center gap-1.5 hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Get in touch{" "}
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
              </a>
            </nav>
          </div>
          <div className="relative mt-12 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 pt-6 text-micro text-product-text-secondary md:grid-cols-[1fr_auto_1fr] md:gap-x-4 md:gap-y-2">
            <div className="contents md:flex md:flex-wrap md:items-center md:gap-x-4 md:gap-y-1">
              <span className="whitespace-nowrap max-md:order-3">
                © <CopyrightYear initialYear={new Date().getFullYear()} /> Waitlyze
              </span>
              <div className="max-md:order-1 max-md:col-span-2">
                <SystemStatusLink />
              </div>
            </div>
            <div className="flex items-center gap-1 max-md:order-2 max-md:-mr-2.5 max-md:justify-self-end">
              <a
                href="https://github.com/FALAK097/waitlyze"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Waitlyze on GitHub"
                className="inline-flex min-h-10 min-w-10 items-center justify-center text-product-text-primary transition-colors hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                <GitHubMark size={18} />
              </a>
              <a
                href="https://x.com/FalakGala097"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Falak Gala on X"
                className="inline-flex min-h-10 min-w-10 items-center justify-center text-product-text-primary transition-colors hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                <svg
                  viewBox="0 0 1200 1227"
                  width="18"
                  height="18"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M714.163 519.284 1160.89 0h-105.86L667.137 450.887 357.328 0H0l468.492 681.821L0 1226.37h105.866l409.625-476.152 327.181 476.152H1200L714.137 519.284h.026ZM569.165 687.828l-47.468-67.894-377.686-540.24h162.604l304.797 435.991 47.468 67.894 396.2 566.721H892.476L569.165 687.854v-.026Z" />
                </svg>
              </a>
            </div>
            <a
              href="https://falakgala.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 justify-self-end whitespace-nowrap hover:text-product-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 max-md:order-4 max-md:col-span-2"
            >
              Made by Falak Gala
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
            </a>
          </div>
          <ListingBadges />
        </div>
      </footer>
    </div>
  );
}
