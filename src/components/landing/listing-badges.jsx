// Directory badges shown in the public footer.
//
// Each badge keeps the markup its directory published, so the href and img src
// stay exactly as issued. Badges scroll horizontally in a seamless marquee
// across the footer (pausing on hover/focus, and falling back to a wrapped row
// when `prefers-reduced-motion: reduce` is active).
const RENDER_WIDTH = 180;

const BADGES = [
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
          tabIndex={clone ? -1 : undefined}
          className="inline-flex shrink-0 items-center"
        >
          <img
            src={badge.src}
            alt={clone ? "" : badge.alt}
            width={badge.width}
            height={badge.height}
            loading="lazy"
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
