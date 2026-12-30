// Directory badges shown in the public footer.
//
// Each badge keeps the markup its directory published, so the href and img src
// stay exactly as issued. Badges scroll horizontally in a seamless marquee
// across the footer (pausing on hover/focus, and falling back to a wrapped row
// when `prefers-reduced-motion: reduce` is active).
const RENDER_WIDTH = 180;

const BADGES = [
  {
    href: "https://firstlook.tools",
    src: "https://firstlook.tools/badge/badge_light.svg",
    alt: "Featured on First Look",
    width: 200,
    height: 54,
    rel: "noopener",
    eager: true,
  },
  {
    href: "https://usefulshelf.co/apps/waitlyze?utm_source=waitlyze.com&utm_medium=referral&utm_campaign=badge&utm_content=lime",
    src: "https://usefulshelf.co/badge/waitlyze.svg?theme=lime",
    alt: "Featured on UsefulShelf",
    width: 240,
    height: 64,
    rel: "nofollow noopener",
  },
  {
    href: "https://launchpad.scienceofapps.com/p/waitlyze?ref=badge",
    src: "https://launchpad.scienceofapps.com/badge/waitlyze?type=listed&theme=light",
    alt: "Waitlyze on Science of Apps",
    width: 240,
    height: 69,
    rel: "noopener noreferrer",
  },
  {
    href: "https://dodolaunch.com/p/waitlyze?ref=badge",
    src: "https://dodolaunch.com/badge/waitlyze?theme=light",
    alt: "Waitlyze on DodoLaunch",
    width: 240,
    height: 52,
    rel: "noopener noreferrer",
  },
  {
    href: "https://peerpush.com/p/waitlyze",
    src: "https://peerpush.com/p/waitlyze/badge.png",
    alt: "Waitlyze on PeerPush",
    width: 230,
    height: 65,
    rel: "noopener",
  },
  {
    href: "https://www.claudeai.directory/launches/waitlyze",
    src: "https://www.claudeai.directory/badge/waitlyze",
    alt: "Waitlyze - Listed on Claude AI Directory",
    width: 220,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://allmcps.com/mcp/waitlyze-mcp?verify=3ecc974d-f33b-4534-b102-205423f7bc9d",
    src: "https://allmcps.com/api/badge/waitlyze-mcp?style=directory&theme=light",
    alt: "AllMCPs",
    width: 220,
    height: 40,
    rel: "noopener",
  },
  {
    href: "https://saaslineup.com/product/waitlyze?ref=badge",
    src: "https://saaslineup.com/badge/waitlyze.svg",
    alt: "Featured on SaaSLineup",
    width: 182,
    height: 46,
    rel: "dofollow noopener noreferrer",
  },
  {
    href: "https://indielineup.com/product/waitlyze?ref=badge",
    src: "https://indielineup.com/badge/waitlyze.svg",
    alt: "Featured on IndieLineup",
    width: 182,
    height: 46,
    rel: "dofollow noopener noreferrer",
  },
  {
    href: "https://www.website.show",
    src: "https://www.website.show/badge/websiteshow-badge-light-c1.svg",
    alt: "Featured on website.show",
    width: 216,
    height: 64,
    rel: "noopener noreferrer",
  },
  {
    href: "https://toolradar.com/tools/waitlyze",
    src: "https://toolradar.com/api/badge/waitlyze?type=review&style=light&v=5",
    alt: "Waitlyze on Toolradar",
    width: 280,
    height: 80,
    rel: "noopener noreferrer",
  },
  {
    href: "https://bowora.com/?via=d9rkideb",
    src: "https://bowora.com/api/badge?startup=waitlyze.com&theme=light",
    alt: "Featured on Bowora",
    width: 210,
    height: 50,
    rel: "noopener",
  },
  {
    href: "https://sellwithboost.com",
    src: "https://sellwithboost.com/badge/listing.svg",
    alt: "Listed on Sell With boost",
    width: 180,
    height: 40,
    rel: "noopener noreferrer",
  },
  {
    href: "https://launchbuff.com/products/waitlyze-e7r1k4",
    src: "https://launchbuff.com/badge-featured-light.svg",
    alt: "Featured on LaunchBuff",
    width: 200,
    height: 54,
    rel: "noopener noreferrer",
  },
  {
    href: "https://www.launchvoid.com/startup/waitlyze",
    src: "https://www.launchvoid.com/api/badge/waitlyze.svg",
    alt: "Featured on LaunchVoid",
    width: 210,
    height: 54,
    rel: "noopener noreferrer",
  },
  {
    href: "https://golanz.com/projects/waitlyze?utm_source=badge",
    src: "https://golanz.com/golanz/images/badges/featured-on-light.svg",
    alt: "Featured on GoLanz",
    width: 220,
    height: 54,
    rel: "noopener noreferrer",
  },
  {
    href: "https://findtoolfor.com/projects/waitlyze?utm_source=badge",
    src: "https://findtoolfor.com/findtoolfor/images/badges/featured-on-light.svg",
    alt: "Featured on FindToolFor",
    width: 220,
    height: 54,
    rel: "noopener noreferrer",
  },
  {
    href: "https://www.weekhack.com/",
    src: "https://www.weekhack.com/api/badge/waitlyze",
    alt: "Waitlyze on WeekHack",
    width: 250,
    height: 54,
    rel: "noopener noreferrer",
  },
  {
    href: "https://shiporsleep.com/",
    src: "https://shiporsleep.com/badges/listed-on-shiporsleep-white.svg",
    alt: "Listed on ShipOrSleep",
    width: 190,
    height: 56,
    rel: "noopener",
  },
  {
    href: "https://tools.launchllama.co/",
    src: "https://tools.launchllama.co/featured-badge-white.jpg?v=5",
    alt: "Launch Llama Tools",
    width: 200,
    height: 52,
    rel: "noopener noreferrer",
  },
  {
    href: "https://hereismysaas.com/?ref=waitlyze.com",
    src: "https://hereismysaas.com/listed-light.svg",
    alt: "Listed on HereIsMySaaS",
    width: 162,
    height: 29,
    rel: "noopener",
  },
  {
    href: "https://fazier.com",
    src: "https://fazier.com/api/v1//public/badges/launch_badges.svg?badge_type=featured&theme=light",
    alt: "Featured on Fazier",
    width: 215,
    height: 51,
    rel: "noopener noreferrer",
  },
  {
    href: "https://smollaunch.com",
    src: "https://smollaunch.com/badges/featured.svg",
    alt: "Waitlyze — Featured on Smol Launch",
    width: 250,
    height: 60,
    rel: "noopener",
  },
  {
    href: "https://startupbase.io/products/waitlyze?utm_source=startupbase&utm_medium=badge&utm_campaign=launch-badge-light",
    src: "https://statics.startupbase.io/site/badges/launched-on-sb.svg",
    alt: "Launched on StartupBase",
    width: 220,
    height: 55,
    rel: "noopener noreferrer",
  },
  {
    href: "https://publishyoursaas.com",
    src: "https://publishyoursaas.com/publishyoursaas-badge.svg",
    alt: "Listed on PublishYourSaaS",
    width: 240,
    height: 60,
    rel: "noopener",
    dataPublishYourSaasBadge: "manual-submission",
  },
  {
    href: "https://appalist.com/ai/waitlyze",
    src: "https://appalist.com/assets/images/badge.png",
    alt: "Listed on Appa List",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://aitechviral.com/ai/waitlyze",
    src: "https://aitechviral.com/assets/images/badge.png",
    alt: "Listed on AI Tech Viral",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://goodaitools.com/ai/waitlyze",
    src: "https://goodaitools.com/assets/images/badge.png",
    alt: "Listed on Good AI Tools",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://acidtools.com/ai/waitlyze",
    src: "https://acidtools.com/assets/images/badge.png",
    alt: "Listed on Acid Tools",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://saasbison.com",
    src: "https://saasbison.com/badge.png",
    alt: "Featured on SaaSBison",
    width: 200,
    height: 54,
    rel: "dofollow noopener",
  },
  {
    href: "https://shinylaunch.com/product/waitlyze",
    src: "https://shinylaunch.com/assets/images/badge.png",
    alt: "Listed on ShinyLaunch",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://aixcollection.com/ai/waitlyze",
    src: "https://aixcollection.com/assets/images/badge.png",
    alt: "Listed on AI X Collection",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://aitoolgrove.com/ai/waitlyze",
    src: "https://aitoolgrove.com/assets/images/badge.png",
    alt: "Listed on AI Tool Grove",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://appdiscoveries.com/product/waitlyze",
    src: "https://appdiscoveries.com/assets/images/badge.png",
    alt: "Listed on App Discoveries",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://appindexerhub.com/product/waitlyze",
    src: "https://appindexerhub.com/assets/images/badge.png",
    alt: "Listed on App Indexer Hub",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://appmaproom.com/product/waitlyze",
    src: "https://appmaproom.com/assets/images/badge.png",
    alt: "Listed on App Maproom",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://twelve.tools",
    src: "https://twelve.tools/badge0-white.svg",
    alt: "Featured on Twelve Tools",
    width: 148,
    height: 40,
    rel: "noopener",
  },
  {
    href: "https://mossai.org",
    src: "https://mossai.org/badge/featured.svg",
    alt: "Featured on MossAI",
    width: 140,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://unitelist.com/product/waitlyze",
    src: "https://unitelist.com/assets/images/badge.png",
    alt: "Listed on Unite List",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://startupbenchmarks.com/product/waitlyze",
    src: "https://startupbenchmarks.com/assets/images/badge.png",
    alt: "Listed on Startup Benchmarks",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://productwing.com/product/waitlyze",
    src: "https://productwing.com/assets/images/badge.png",
    alt: "Listed on Product Wing",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://marketingdb.live",
    src: "https://marketingdb.live/badge.svg",
    alt: "Launched on MarketingDB",
    width: 190,
    height: 44,
    rel: "noopener",
  },
  {
    href: "https://tooldisk.com",
    src: "https://tooldisk.com/badge/badge_dark.svg",
    alt: "Featured on ToolDisk.com",
    width: 200,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://deeplaunch.io",
    src: "https://deeplaunch.io/badge/badge_dark.svg",
    alt: "Featured on DeepLaunch.io",
    width: 200,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://themicrosaasdir.com/product/waitlyze?ref=badge",
    src: "https://themicrosaasdir.com/badge/waitlyze.svg",
    alt: "Featured on TheMicroSaaSDir",
    width: 182,
    height: 46,
    rel: "noopener",
  },
  {
    href: "https://thesaasdir.com/product/waitlyze?ref=badge",
    src: "https://thesaasdir.com/badge/waitlyze.svg",
    alt: "Featured on TheSaaSDir",
    width: 182,
    height: 46,
    rel: "noopener",
  },
  {
    href: "https://thedevtoolsdir.com/product/waitlyze?ref=badge",
    src: "https://thedevtoolsdir.com/badge/waitlyze.svg",
    alt: "Featured on TheDevToolsDir",
    width: 182,
    height: 46,
    rel: "noopener",
  },
  {
    href: "https://thedevtoolsindex.com/product/waitlyze?ref=badge",
    src: "https://thedevtoolsindex.com/badge/waitlyze.svg",
    alt: "Featured on TheDevToolsIndex",
    width: 182,
    height: 46,
    rel: "noopener",
  },
  {
    href: "https://thedevtoolslist.com/product/waitlyze?ref=badge",
    src: "https://thedevtoolslist.com/badge/waitlyze.svg",
    alt: "Featured on TheDevToolsList",
    width: 182,
    height: 46,
    rel: "noopener",
  },
  {
    href: "https://theaitoolsdir.com/product/waitlyze?ref=badge",
    src: "https://theaitoolsdir.com/badge/waitlyze.svg",
    alt: "Featured on TheAIToolsDir",
    width: 182,
    height: 46,
    rel: "noopener",
  },
  {
    href: "https://dododirectory.com",
    src: "https://dododirectory.com/badge-light.png",
    alt: "Featured on DodoDirectory",
    width: 200,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://web-review.com/go/waitlyze.com",
    src: "https://web-review.com/badge.png",
    alt: "Featured on Web Review",
    width: 200,
    height: 54,
    rel: "dofollow noopener",
  },
  {
    href: "https://showmebest.ai",
    src: "https://showmebest.ai/badge/feature-badge-white.webp",
    alt: "Featured on ShowMeBestAI",
    width: 220,
    height: 60,
    rel: "noopener",
  },
  {
    href: "https://saascubes.com",
    src: "https://saascubes.com/images/badges/badge-light.png",
    alt: "Featured on SaaS Cubes",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://buythissquare.com/",
    src: "https://buythissquare.com/assets/images/badge.png",
    alt: "Listed on Buy This Square",
    width: 210,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://productsfarm.com/product/waitlyze",
    src: "https://productsfarm.com/api/badge/waitlyze",
    alt: "Waitlyze on ProductsFarm",
    width: 220,
    height: 48,
    rel: "noopener",
  },
  {
    href: "https://freesaasdirectories.com/tools/waitlyze",
    src: "https://freesaasdirectories.com/badges/featured-on-fsds.svg",
    alt: "Featured on FreeSaaSDirectories",
    width: 220,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://romanlaunch.com/products/waitlyze",
    src: "https://romanlaunch.com/badges/v1/day-3-light.svg",
    alt: "#3 Product of the Day on Roman Launch",
    width: 250,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://toastlaunch.com/products/waitlyze",
    src: "https://toastlaunch.com/badges/live/waitlyze/light.svg",
    alt: "Featured on ToastLaunch",
    width: 220,
    height: 54,
    rel: "noopener",
    dataToastlaunch: "waitlyze",
  },
  {
    href: "https://aidreamhub.com",
    src: "https://aidreamhub.com/api/badge",
    alt: "Featured on AI Dreamhub",
    width: 200,
    height: 54,
    rel: "noopener",
  },
  {
    href: "https://sumodir.com/item/waitlyze-waitlyzecom",
    src: "https://sumodir.com/badge.png",
    alt: "Featured on SumoDir",
    width: 200,
    height: 54,
    rel: "dofollow noopener",
  },
];

function BadgeGroup({ clone = false }) {
  return (
    <div
      aria-hidden={clone || undefined}
      className={
        clone
          ? "footer-badge-marquee__clone flex shrink-0 items-center gap-6 pr-6"
          : "flex shrink-0 items-center gap-6 pr-6"
      }
    >
      {BADGES.map((badge) => (
        <a
          key={badge.src}
          href={badge.href}
          target="_blank"
          rel={badge.rel}
          data-publishyoursaas-badge={badge.dataPublishYourSaasBadge}
          data-toastlaunch={badge.dataToastlaunch}
          tabIndex={clone ? -1 : undefined}
          className="inline-flex shrink-0 items-center"
        >
          <img
            src={badge.src}
            alt={clone ? "" : badge.alt}
            width={badge.width}
            height={badge.height}
            loading={badge.eager ? "eager" : "lazy"}
            decoding="async"
            style={{
              width: badge.height === 40 ? "auto" : RENDER_WIDTH,
              height: badge.height === 40 ? 40 : "auto",
            }}
            className="max-w-full"
          />
        </a>
      ))}
    </div>
  );
}

export default function ListingBadges() {
  return (
    <div
      role="region"
      aria-label="Featured launch directories"
      className="footer-badge-marquee mt-8"
    >
      <div className="footer-badge-marquee__track">
        <BadgeGroup />
        <BadgeGroup clone />
      </div>
    </div>
  );
}
