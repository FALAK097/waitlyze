import { SettingsPanelSkeleton } from "@/components/product/settings-panel-skeleton";
import { SettingsSectionNavigation } from "@/components/product/settings-section-nav";

export default function SettingsLoading() {
  return (
    <div className="w-full min-w-0">
      <div className="flex items-start gap-8 max-md:flex-col max-md:gap-8 lg:gap-12 xl:gap-18">
        <aside className="sticky top-6 w-52.5 min-w-0 shrink-0 max-md:static max-md:w-full">
          <h1 className="mt-0! mb-7.5! text-xl! max-md:mb-4!">Settings</h1>
          <SettingsSectionNavigation />
        </aside>
        <SettingsPanelSkeleton />
      </div>
    </div>
  );
}
