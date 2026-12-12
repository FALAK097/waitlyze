import { redirect } from "next/navigation";

export default async function ProjectsRedirectPage({ searchParams }) {
  const params = await searchParams;
  const search = new URLSearchParams();
  for (const key of ["q", "status", "kind", "sort", "page", "dismissBlueprint"]) {
    const raw = params?.[key];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === "string" && value) search.set(key, value);
  }
  const qs = search.toString();
  redirect(qs ? `/waitlists?${qs}` : "/waitlists");
}
