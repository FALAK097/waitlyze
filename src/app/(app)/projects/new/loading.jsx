import { ProductContentSkeleton } from "@/components/product/content-skeleton";

export default function NewWaitlistLoading() {
  return (
    <section className="product-ui" aria-label="Loading new project">
      <ProductContentSkeleton label="Loading new project" variant="create" />
    </section>
  );
}
