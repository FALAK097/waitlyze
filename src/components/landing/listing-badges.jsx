// Directory badges shown in the public footer.
//
// Each badge keeps the markup its directory published, so the href and img src
// stay exactly as issued. All badges render at a shared 200px width so the
// five-badge row fits the footer's 1088px content width on one line on
// desktop; the height follows each badge's own aspect ratio so nothing is
// stretched. `max-w-full` lets the badges shrink proportionally on narrow
// screens instead of overflowing the footer.
const RENDER_WIDTH = 200;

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
];

export default function ListingBadges() {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
      {BADGES.map((badge) => (
        <a
          key={badge.src}
          href={badge.href}
          target="_blank"
          rel={badge.rel}
          className="inline-flex shrink-0"
        >
          <img
            src={badge.src}
            alt={badge.alt}
            width={badge.width}
            height={badge.height}
            loading="lazy"
            decoding="async"
            style={{ width: RENDER_WIDTH }}
            className="h-auto max-w-full"
          />
        </a>
      ))}
    </div>
  );
}
