export function projectWidth(pathname) {
  return /^\/waitlists\/(?!new(?:\/|$))[^/]+(?:\/(?:analytics|subscribers))?\/?$/.test(pathname)
    ? "max-w-384"
    : "max-w-288";
}
