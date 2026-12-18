import Link from "next/link";
import { notFound } from "next/navigation";

import { BlogCta } from "@/components/blog/blog-cta";
import { PostCard } from "@/components/blog/post-card";
import PublicShell from "@/components/landing/public-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { getPosts, getReadingMinutes, getTags, MIN_INDEXABLE_TAG_POSTS } from "@/lib/blog-source";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

export function generateStaticParams() {
  return getTags().map((tag) => ({ tag: tag.slug }));
}

function findTag(slug) {
  return getTags().find((tag) => tag.slug === slug);
}

export async function generateMetadata({ params }) {
  const { tag: slug } = await params;
  const tag = findTag(slug);
  if (!tag) return { title: "Topic not found" };
  const title = `${tag.name} Waitlist & Launch Guides | Waitlyze Blog`;
  const description = `Read Waitlyze ${tag.name.toLowerCase()} guides for launch planning, with practical advice on audience growth, conversion, and turning early interest into customers.`;
  return {
    title: { absolute: title },
    description,
    ...(tag.count < MIN_INDEXABLE_TAG_POSTS && { robots: { index: false, follow: true } }),
    alternates: { canonical: `/blog/tag/${tag.slug}` },
    openGraph: {
      type: "website",
      url: `/blog/tag/${tag.slug}`,
      title,
      description,
      images: ["/opengraph-image"],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

const containerClasses = "public-container";

export default async function BlogTagPage({ params }) {
  const { tag: slug } = await params;
  const tag = findTag(slug);
  if (!tag) notFound();
  const posts = getPosts().filter((post) => post.data.tags.includes(tag.name));
  const minutes = new Map(
    await Promise.all(posts.map(async (post) => [post.url, await getReadingMinutes(post)])),
  );

  return (
    <PublicShell>
      <JsonLd
        data={[
          {
            "@type": "CollectionPage",
            name: `${tag.name} guides`,
            url: absoluteUrl(`/blog/tag/${tag.slug}`),
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: tag.name, path: `/blog/tag/${tag.slug}` },
          ]),
        ]}
      />
      <main id="main-content" className="scroll-mt-28">
        <section
          className={cn(containerClasses, `pt-14 pb-10 md:pt-18`)}
          aria-labelledby="tag-title"
        >
          <nav aria-label="Breadcrumb">
            <Link
              href="/blog"
              className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
            >
              ← All articles
            </Link>
          </nav>
          <h1
            id="tag-title"
            className="mt-8 max-w-3xl font-product-display text-5xl leading-tight font-medium tracking-tighter text-balance lg:text-6xl"
          >
            {tag.name}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-normal text-product-text-secondary">
            {posts.length} {posts.length === 1 ? "article" : "articles"} about{" "}
            {tag.name.toLowerCase()}.
          </p>
        </section>
        <section className={cn(containerClasses, `pb-18`)} aria-label={`${tag.name} articles`}>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.url} post={post} minutes={minutes.get(post.url)} />
            ))}
          </div>
        </section>
        <section className={cn(containerClasses, `pb-18`)}>
          <BlogCta compact />
        </section>
      </main>
    </PublicShell>
  );
}
