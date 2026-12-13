import Link from "next/link";

import LegalDocument from "@/components/landing/legal-document";

export const metadata = {
  title: "Terms of Service",
  description:
    "Learn about our terms of service, including user responsibilities, acceptable use, and legal requirements for using Waitlyze's forms and waitlist platform.",
  alternates: {
    canonical: "/terms",
    types: { "text/markdown": [{ url: "/terms.md", title: "Terms of Service (Markdown)" }] },
  },
  openGraph: {
    type: "website",
    url: "/terms",
    title: "Terms of Service | Waitlyze",
    description:
      "Learn about our terms of service, including user responsibilities, acceptable use, and legal requirements for using Waitlyze's forms and waitlist platform.",
    images: ["/opengraph-image"],
  },
};

const sections = [
  {
    id: "acceptance-of-terms",
    label: "Acceptance of Terms",
  },
  {
    id: "description-of-service",
    label: "Description of Service",
  },
  {
    id: "eligibility",
    label: "Eligibility",
  },
  {
    id: "user-accounts",
    label: "User Accounts",
  },
  {
    id: "user-conduct",
    label: "User Conduct",
  },
  {
    id: "intellectual-property",
    label: "Intellectual Property",
  },
  {
    id: "termination-of-service",
    label: "Termination of Service",
  },
  {
    id: "limitation-of-liability",
    label: "Limitation of Liability",
  },
  {
    id: "modifications-to-terms",
    label: "Modifications to Terms",
  },
  {
    id: "third-party-ai-clients",
    label: "Third-Party AI Clients",
  },
  {
    id: "subscriptions-and-billing",
    label: "Subscriptions and Billing",
  },
  {
    id: "contact-information",
    label: "Contact Information",
  },
];

export default function LegalPage() {
  return (
    <LegalDocument
      title="Terms of Service"
      description="The terms that apply when you use Waitlyze."
      sections={sections}
      lastUpdated="November 18, 2026"
    >
      <p>
        Welcome to Waitlyze ("Platform," "Service," "we," "us," "our"). By accessing or using{" "}
        <Link prefetch={false} href="https://waitlyze.com">
          www.waitlyze.com
        </Link>
        ("Website"), you agree to comply with and be bound by these Terms of Service ("Terms"). If
        you do not agree to these Terms, you may not use our services.
      </p>

      <h2 id="acceptance-of-terms">1. Acceptance of Terms</h2>
      <p>
        By creating an account or accessing our Platform, you accept and agree to be bound by these{" "}
        <Link prefetch={false} href="/terms">
          Terms
        </Link>
        , our{" "}
        <Link prefetch={false} href="/privacy">
          Privacy Policy
        </Link>
        , and any other policies or guidelines that we may implement.
      </p>

      <h2 id="description-of-service">2. Description of Service</h2>
      <p>
        Waitlyze provides a platform for creating forms, collecting responses, and managing
        waitlists and referral campaigns. The platform may collect analytics to enhance user
        experience, which is detailed in our{" "}
        <Link prefetch={false} href="/privacy">
          Privacy Policy
        </Link>
        .
      </p>

      <h2 id="eligibility">3. Eligibility</h2>
      <p>
        You must be at least 18 years of age or have permission from a legal guardian to use our
        services. By using the Platform, you confirm that you meet these requirements.
      </p>

      <h2 id="user-accounts">4. User Accounts</h2>
      <p>
        You are responsible for maintaining the confidentiality of your account information. You are
        solely responsible for all activities that occur under your account.
      </p>

      <h2 id="user-conduct">5. User Conduct</h2>
      <p>Users agree to use the Platform responsibly and may not:</p>
      <ul>
        <li>Engage in any illegal or unauthorized activities</li>
        <li>
          Violate or infringe upon the rights of others, including intellectual property rights
        </li>
        <li>
          Use automated means to access the Platform, except to retrieve public pages allowed by our{" "}
          <Link prefetch={false} href="/ai.txt">
            AI access policy
          </Link>{" "}
          and robots.txt; this exception does not permit automated access to accounts, private data,
          or authenticated features
        </li>
      </ul>

      <h2 id="intellectual-property">6. Intellectual Property</h2>
      <p>
        All content provided on the Platform, including logos, graphics, and text, is owned by
        Waitlyze or our partners. Users are not granted any license to use this content without
        permission.
      </p>

      <h2 id="termination-of-service">7. Termination of Service</h2>
      <p>
        We reserve the right to suspend or terminate access to the Platform without notice if you
        violate these Terms.
      </p>

      <h2 id="limitation-of-liability">8. Limitation of Liability</h2>
      <p>
        To the fullest extent permitted by law, Waitlyze shall not be liable for any damages
        resulting from the use or inability to use our services.
      </p>

      <h2 id="modifications-to-terms">9. Modifications to Terms</h2>
      <p>
        We reserve the right to update these Terms at any time. We will notify users of any material
        changes, and continued use of the Platform indicates acceptance of the revised Terms.
      </p>

      <h2 id="third-party-ai-clients">10. Third-Party AI Clients</h2>
      <p>
        You may connect Waitlyze to ChatGPT or another compatible AI client through OAuth and MCP.
        You are responsible for reviewing the permissions requested by that client and for actions
        you authorize it to take. The third-party client is governed by its own terms and privacy
        policy. You can revoke its Waitlyze access at any time.
      </p>

      <h2 id="subscriptions-and-billing">11. Subscriptions and Billing</h2>
      <p>
        Waitlyze offers a free plan and a paid Pro plan billed monthly or annually. Current prices
        are shown on our{" "}
        <Link prefetch={false} href="/pricing">
          pricing page
        </Link>
        ; applicable taxes are calculated at checkout based on your billing location. Paid
        subscriptions renew automatically for the selected interval until canceled. The workspace
        owner can manage or cancel renewal from Billing in workspace settings. A cancellation takes
        effect at the end of the current paid period. Refunds are governed by our{" "}
        <Link prefetch={false} href="/refund-policy">
          Refund Policy
        </Link>
        . Dodo Payments acts as Merchant of Record for purchases and handles checkout, invoices, and
        customer-facing transaction taxes.
      </p>

      <h2 id="contact-information">12. Contact Information</h2>
      <p>
        For questions about these Terms, please contact us at{" "}
        <Link
          prefetch={false}
          href="mailto:support@waitlyze.com"
          className="text-purple-600 hover:text-purple-800"
        >
          support@waitlyze.com
        </Link>
        .
      </p>
    </LegalDocument>
  );
}
