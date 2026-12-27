import { requireCampaignPage } from "@/lib/workspaces/authorize";

export default async function EmailsLayout({ children, params }) {
  const { id } = await params;
  await requireCampaignPage(id, "viewCampaign");
  return children;
}
