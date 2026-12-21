import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export const INK = "#00160d";
export const MUTED = "#5d6b60";
export const ACCENT = "#c6fe1e";
export const BORDER = "#e5eae4";
export const SURFACE = "#f7f9f5";

const fontFamily = "'Helvetica Neue', Helvetica, Arial, sans-serif";

function Wordmark({ label = "waitlyze" }) {
  if (label !== "waitlyze") {
    return (
      <Text
        data-email-part="brand-header"
        style={{ margin: 0, fontSize: 17, fontWeight: 700, letterSpacing: "-0.035em", color: INK }}
      >
        {label}
      </Text>
    );
  }
  return (
    <table
      data-email-part="brand-header"
      role="presentation"
      cellPadding="0"
      cellSpacing="0"
      style={{ borderCollapse: "collapse" }}
    >
      <tbody>
        <tr>
          <td style={{ verticalAlign: "middle", paddingRight: 8 }}>
            <Link href="https://waitlyze.com" style={{ display: "inline-block" }}>
              <Img
                src="https://waitlyze.com/web-app-manifest-192x192.png"
                alt="Waitlyze"
                width="24"
                height="24"
                style={{ display: "block", border: 0 }}
              />
            </Link>
          </td>
          <td style={{ verticalAlign: "middle" }}>
            <Link
              href="https://waitlyze.com"
              style={{
                fontSize: 18,
                lineHeight: "24px",
                fontWeight: 700,
                letterSpacing: "-0.035em",
                color: INK,
                textDecoration: "none",
              }}
            >
              waitlyze
            </Link>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function EmailLayout({ preview, heading, children, footer, brandName = "waitlyze" }) {
  const isPlatformBrand = brandName === "waitlyze";
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          margin: 0,
          padding: "44px 20px",
          backgroundColor: "#ffffff",
          fontFamily,
          color: INK,
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto" }}>
          <Section style={{ paddingBottom: 42, borderBottom: `1px solid ${BORDER}` }}>
            <Wordmark label={brandName} />
          </Section>
          <Section style={{ paddingTop: 36 }}>
            {heading ? (
              <Heading
                data-email-part="heading"
                style={{
                  margin: "0 0 18px",
                  fontSize: 30,
                  lineHeight: "38px",
                  letterSpacing: "-0.04em",
                  fontWeight: 650,
                  color: INK,
                }}
              >
                {heading}
              </Heading>
            ) : null}
            {children}
          </Section>
          <Section style={{ paddingTop: 44 }}>
            <Hr style={{ borderColor: BORDER, margin: "0 0 20px" }} />
            <Text
              data-email-part="footer"
              style={{ margin: 0, fontSize: 12, lineHeight: "20px", color: MUTED }}
            >
              {footer ||
                `You’re receiving this email because of activity on ${isPlatformBrand ? "your Waitlyze workspace" : brandName}.`}
            </Text>
            {isPlatformBrand ? (
              <Text
                data-email-part="brand-footer"
                style={{ margin: "12px 0 0", fontSize: 12, color: MUTED }}
              >
                <Link
                  href="https://waitlyze.com"
                  style={{ color: MUTED, textDecoration: "underline" }}
                >
                  Waitlyze
                </Link>{" "}
                · Build an audience before you launch.
              </Text>
            ) : null}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function Paragraph({ children }) {
  return (
    <Text
      data-email-part="paragraph"
      style={{ margin: "0 0 17px", fontSize: 15, lineHeight: "25px", color: INK }}
    >
      {children}
    </Text>
  );
}

export function Muted({ children }) {
  return (
    <Text
      data-email-part="note"
      style={{ margin: "20px 0 0", fontSize: 13, lineHeight: "21px", color: MUTED }}
    >
      {children}
    </Text>
  );
}

export function PrimaryLink({ href, children }) {
  return (
    <Section style={{ padding: "4px 0 26px" }}>
      <Link
        data-email-part="cta"
        href={href}
        style={{
          display: "inline-block",
          backgroundColor: ACCENT,
          color: INK,
          fontSize: 14,
          lineHeight: "20px",
          fontWeight: 700,
          textDecoration: "none",
          padding: "13px 21px",
          borderRadius: 6,
        }}
      >
        {children}
      </Link>
    </Section>
  );
}

export function NextSteps({ items }) {
  return (
    <Section data-email-part="steps" style={{ paddingTop: 20, borderTop: `1px solid ${BORDER}` }}>
      <Text
        data-email-part="steps-title"
        style={{
          margin: "0 0 18px",
          fontSize: 12,
          lineHeight: "18px",
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: MUTED,
        }}
      >
        A good place to start
      </Text>
      {items.map(({ title, description }, index) => (
        <Text
          key={title}
          data-email-part="step-item"
          style={{
            margin: index === items.length - 1 ? 0 : "0 0 16px",
            fontSize: 14,
            lineHeight: "22px",
            color: INK,
          }}
        >
          <span
            data-email-part="step-number"
            style={{ display: "inline-block", width: 26, color: "#55731d", fontWeight: 700 }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <strong data-email-part="step-title">{title}</strong>
          <br />
          <span
            data-email-part="step-description"
            style={{ display: "inline-block", paddingLeft: 26, color: MUTED }}
          >
            {description}
          </span>
        </Text>
      ))}
    </Section>
  );
}

export function DetailList({ items }) {
  return (
    <Section
      data-email-part="details"
      style={{ backgroundColor: SURFACE, borderRadius: 6, padding: "16px 18px", marginBottom: 24 }}
    >
      {items.map(({ label, value }, index) => (
        <Text
          key={label}
          data-email-part="detail-row"
          style={{
            margin: index === 0 ? 0 : "10px 0 0",
            fontSize: 13,
            lineHeight: "20px",
            color: MUTED,
          }}
        >
          <span
            data-email-part="detail-label"
            style={{ display: "inline-block", minWidth: 72, color: MUTED }}
          >
            {label}
          </span>
          <span data-email-part="detail-value" style={{ fontWeight: 600, color: INK }}>
            {value}
          </span>
        </Text>
      ))}
    </Section>
  );
}

export function FallbackLink({ href }) {
  return (
    <Text
      data-email-part="fallback-link"
      style={{ margin: 0, fontSize: 12, lineHeight: "18px", color: MUTED, wordBreak: "break-all" }}
    >
      Or paste this link into your browser:{" "}
      <Link data-email-part="fallback-url" href={href} style={{ color: MUTED }}>
        {href}
      </Link>
    </Text>
  );
}
