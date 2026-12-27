import { isIP } from "node:net";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import ct from "countries-and-timezones";

// Cloudflare may URL-encode city and region metadata. Keep malformed values
// rather than discarding geo data for a request.
const decodeHeader = (value) => {
  if (!value) return value;
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return value;
  }
};

function normalizeIp(value) {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const version = isIP(trimmed);
  if (!version) return null;
  return version === 6 ? new URL(`http://[${trimmed}]/`).hostname.slice(1, -1) : trimmed;
}

export const getIpAddress = (request) => {
  const cloudflareIp = normalizeIp(request.headers.get("cf-connecting-ip"));
  if (cloudflareIp) return cloudflareIp;
  if (process.env.NODE_ENV !== "production") {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
      const first = normalizeIp(forwarded.split(",")[0]);
      if (first) return first;
    }
    const realIp = normalizeIp(request.headers.get("x-real-ip"));
    if (realIp) return realIp;
  }
  return "::1";
};

export const getGeoInfo = (request) => {
  try {
    if (process.env.NODE_ENV === "development") {
      return {
        country: "IN",
        city: "Thane",
        region: "MH",
        latitude: "19.2183",
        longitude: "72.9781",
        timezone: "Asia/Kolkata",
      };
    }

    const headers = request.headers;
    let edge = {};
    try {
      edge =
        getCloudflareContext().cf || globalThis[Symbol.for("__cloudflare-context__")]?.cf || {};
    } catch {
      edge = globalThis[Symbol.for("__cloudflare-context__")]?.cf || {};
    }
    // Prefer the trusted request.cf context Cloudflare populates at the edge;
    // headers are only a fallback for non-Cloudflare environments and can be
    // spoofed when a zone does not overwrite them.
    const country =
      edge.country || headers.get("cf-ipcountry") || headers.get("x-vercel-ip-country");
    const city = decodeHeader(
      edge.city || headers.get("cf-ipcity") || headers.get("x-vercel-ip-city"),
    );
    const region = decodeHeader(
      edge.regionCode ||
        edge.region ||
        headers.get("cf-region-code") ||
        headers.get("cf-region") ||
        headers.get("x-vercel-ip-country-region"),
    );
    const latitude =
      edge.latitude || headers.get("cf-iplatitude") || headers.get("x-vercel-ip-latitude");
    const longitude =
      edge.longitude || headers.get("cf-iplongitude") || headers.get("x-vercel-ip-longitude");
    const timezone =
      edge.timezone || headers.get("cf-timezone") || headers.get("x-vercel-ip-timezone");

    if (country || city || region || timezone) {
      return {
        country: country || undefined,
        city: city || undefined,
        region: region || undefined,
        latitude: latitude || undefined,
        longitude: longitude || undefined,
        timezone: timezone || undefined,
      };
    }

    return {};
  } catch (error) {
    console.error("Error in getGeoInfo:", error);
    return {};
  }
};

export const getTimeZone = (city, countryCode, fallbackTimezone) => {
  try {
    if (fallbackTimezone) {
      return fallbackTimezone;
    }

    if (city) {
      const timezones = ct.getAllTimezones();
      const matchingTimezone = Object.values(timezones).find((tz) =>
        tz.name.toLowerCase().includes(city.toLowerCase()),
      );
      if (matchingTimezone) {
        return matchingTimezone.name;
      }
    }

    if (countryCode) {
      const countryTimezones = ct.getTimezonesForCountry(countryCode.toUpperCase());
      if (countryTimezones && countryTimezones.length > 0) {
        return countryTimezones[0].name;
      }
    }

    return null;
  } catch (error) {
    console.error("[TimeZone] Error:", error);
    return null;
  }
};
