import { StatusPage } from "@/components/product/status-page";
export default function ProductNotFound() {
  return (
    <StatusPage
      title="Page not found"
      description="This page may have moved, or you may not have access to it."
      href="/projects"
      linkLabel="Back to waitlists"
    />
  );
}
