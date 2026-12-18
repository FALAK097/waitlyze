import {
  ArrowUpRight01Icon,
  Calendar03Icon,
  ChartHistogramIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Edit02Icon,
  FileUploadIcon,
  GlobeIcon,
  Link01Icon,
  Mail01Icon,
  Shield01Icon,
  StarIcon,
  UserCircleIcon,
  ViewOffSlashIcon,
  WorkflowCircle01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

import { cn } from "@/lib/utils";

const features = [
  {
    icon: WorkflowCircle01Icon,
    title: "Conditional logic",
    copy: "Ask relevant follow-ups and choose a different ending for each path.",
    href: "/docs/form-logic",
  },
  {
    icon: ChartHistogramIcon,
    title: "Lead scoring",
    copy: "Give answers points and tag responses to find the people who fit.",
    href: "/docs/form-logic#score-or-tag-answers",
  },
  {
    icon: ViewOffSlashIcon,
    title: "Hidden fields",
    copy: "Pass a campaign source or plan through your link, without another question.",
    href: "/docs/forms#choose-questions-and-a-layout",
  },
  {
    icon: UserCircleIcon,
    title: "Contact details",
    copy: "Collect names, emails, phone numbers, addresses and links.",
    href: "/docs/forms#choose-questions-and-a-layout",
  },
  {
    icon: StarIcon,
    title: "Ratings & NPS",
    copy: "Turn customer feedback into a rating or recommendation score.",
    href: "/docs/analytics",
  },
  {
    icon: FileUploadIcon,
    title: "File uploads",
    copy: "Let people attach a brief, an image or a document to their response.",
    href: "/docs/forms#choose-questions-and-a-layout",
  },
  {
    icon: Calendar03Icon,
    title: "Dates & date ranges",
    copy: "Ask for one date or a range, with limits on past and future dates.",
    href: "/docs/forms#choose-questions-and-a-layout",
  },
  {
    icon: Mail01Icon,
    title: "Email notifications",
    copy: "Get response alerts and send receipts with your connected email sender.",
    href: "/docs/form-responses#choose-response-notifications",
  },
  {
    icon: Clock01Icon,
    title: "Save & resume",
    copy: "Save unfinished responses so people can come back through a private link.",
    href: "/docs/form-responses#save-progress-and-allow-corrections",
    pro: true,
  },
  {
    icon: ArrowUpRight01Icon,
    title: "Redirect on completion",
    copy: "Send people to the next page after they submit their answers.",
    href: "/docs/form-logic#choose-an-ending",
  },
  {
    icon: Shield01Icon,
    title: "Spam protection",
    copy: "Add a bot check before submission to help keep automated responses out.",
    href: "/docs/forms",
  },
  {
    icon: Edit02Icon,
    title: "Answer corrections",
    copy: "Let people fix a response through a private link, within a time window you choose.",
    href: "/docs/form-responses#save-progress-and-allow-corrections",
  },
];

const sharing = [
  {
    mode: "embed",
    title: "Embed",
    copy: "Place a form right inside your website. Keep visitors where they are.",
    href: "/docs/embed#embed-on-your-website",
  },
  {
    mode: "popup",
    title: "Pop-up",
    copy: "Open a form from a button, or after a delay or scroll on your site.",
    href: "/docs/embed",
  },
  {
    mode: "link",
    title: "Share a link",
    copy: "Drop your published link into an email, social post or conversation.",
    href: "/docs/embed#hosted-page",
  },
  {
    mode: "domain",
    title: "Custom domain",
    copy: "Publish on your own branded address, with HTTPS included.",
    href: "/docs/domains",
    pro: true,
  },
];

function SharingIllustration({ mode }) {
  if (mode === "link" || mode === "domain") {
    return (
      <div className={cn("wl-sharing-art", `wl-sharing-art-${mode}`)} aria-hidden="true">
        <HugeiconsIcon
          icon={mode === "link" ? Link01Icon : GlobeIcon}
          size={28}
          strokeWidth={1.5}
        />
        <span className="wl-sharing-address">
          {mode === "link" ? "waitlyze.com/f/feedback" : "forms.yourbrand.com"}
          <HugeiconsIcon
            icon={mode === "link" ? ArrowUpRight01Icon : CheckmarkCircle02Icon}
            size={15}
          />
        </span>
      </div>
    );
  }

  return (
    <div className={cn("wl-sharing-art", `wl-sharing-art-${mode}`)} aria-hidden="true">
      <div className="wl-sharing-browser">
        <div className="wl-sharing-browser-bar">
          <i />
          <i />
          <i />
        </div>
        <div className="wl-sharing-browser-body">
          {mode === "popup" && (
            <div className="wl-sharing-page-lines">
              <i />
              <i />
              <i />
            </div>
          )}
          <div className="wl-sharing-mini-form">
            <span>{mode === "embed" ? "Get early access" : "Join our beta"}</span>
            <div className="wl-sharing-mini-input">Email address</div>
            <div className="wl-sharing-mini-submit">
              Count me in <span>↗</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FormsFeatures() {
  return (
    <section
      id="form-features"
      className="wl-section wl-forms-detail"
      aria-labelledby="form-features-title"
    >
      <div className="wl-section-heading wl-forms-heading">
        <p className="wl-eyebrow">THE FORM TOOLKIT</p>
        <h2 id="form-features-title">Forms that adapt to your audience.</h2>
        <p>Collect the details you need. Make every follow-up count.</p>
      </div>
      <div className="wl-forms-grid">
        {features.map(({ icon, title, copy, href, pro }) => (
          <article className="wl-forms-feature" key={title}>
            <HugeiconsIcon icon={icon} size={22} strokeWidth={1.5} aria-hidden="true" />
            <div>
              <h3>
                <Link href={href}>{title}</Link>
                {pro && <span className="wl-feature-plan">Pro</span>}
              </h3>
              <p>{copy}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="wl-sharing" role="group" aria-labelledby="sharing-title">
        <div className="wl-section-heading wl-forms-heading">
          <h2 id="sharing-title">Share with your audience.</h2>
          <p>Put your form or waitlist wherever your audience already is.</p>
        </div>
        <div className="wl-sharing-grid">
          {sharing.map(({ mode, title, copy, href, pro }) => (
            <article className="wl-sharing-card" key={mode}>
              <SharingIllustration mode={mode} />
              <h3>
                <Link href={href}>{title}</Link>
                {pro && <span className="wl-feature-plan">Pro</span>}
              </h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
