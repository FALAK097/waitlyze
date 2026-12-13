import { Disclosure } from "@/components/ui/disclosure";
/** Visible FAQ. The same content is emitted as FAQPage JSON-LD by the post page. */
export function PostFaq({ faqs }) {
  if (!faqs.length) return null;
  return (
    <section aria-labelledby="post-faq-title" className="mt-14">
      <h2
        id="post-faq-title"
        className="font-product-display text-3xl leading-tight font-semibold tracking-tight"
      >
        Frequently asked questions
      </h2>
      <div className="mt-5 flex flex-col gap-2">
        {faqs.map(({ question, answer }) => (
          <Disclosure key={question} title={question} variant="public-faq">
            {" "}
            <p className="mt-3 max-w-prose text-base leading-relaxed text-pretty text-product-text-secondary">
              {answer}
            </p>
          </Disclosure>
        ))}
      </div>
    </section>
  );
}
