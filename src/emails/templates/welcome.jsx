import { EmailLayout, Muted, NextSteps, Paragraph, PrimaryLink } from "../layout";

export function WelcomeEmail({ name, url }) {
  const greeting = name ? `Welcome, ${name}.` : "Welcome to Waitlyze.";
  return (
    <EmailLayout
      preview="Start with a waitlist or form."
      heading={greeting}
      footer="You’re receiving this email because a Waitlyze account was created for this address."
    >
      <Paragraph>
        Create a waitlist to collect signups or a form to ask questions. You can also import a form
        you already use.
      </Paragraph>
      <PrimaryLink href={url}>Create your first project</PrimaryLink>
      <NextSteps
        items={[
          {
            title: "Start a draft",
            description: "Choose a template, start blank or import questions.",
          },
          { title: "Preview", description: "Try the page as a visitor before publishing." },
          { title: "Publish", description: "Share the link or embed it on your site." },
        ]}
      />
      <Muted>Questions as you get started? Reply to this email - we’re happy to help.</Muted>
    </EmailLayout>
  );
}

WelcomeEmail.PreviewProps = {
  name: "Falak",
  url: "https://waitlyze.com/waitlists/new",
};

export default WelcomeEmail;
