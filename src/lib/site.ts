import { cache } from "react";
import { db } from "@/lib/db";
import { INSTAGRAM_URL, SITE_NAME } from "@/lib/config";
import { clean, parseHours, parseSocialLinks, realNumber } from "@/lib/site-parse";

export type SiteInfo = {
  name: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  mapsUrl: string | null;
  instagramUrl: string;
  socialLinks: { label: string; url: string }[];
  hours: { label: string; value: string }[];
  homepageHeadline: string | null;
  homepageSubheadline: string | null;
  showSoldCars: boolean;
};

const fallback: SiteInfo = {
  name: SITE_NAME, phone: null, whatsapp: null, email: null, address: null, mapsUrl: null,
  instagramUrl: INSTAGRAM_URL, socialLinks: [], hours: [],
  homepageHeadline: null, homepageSubheadline: null, showSoldCars: true,
};

export const getSiteInfo = cache(async (): Promise<SiteInfo> => {
  try {
    const s = await db.businessSettings.findUnique({ where: { id: 1 } });
    if (!s) return fallback;
    return {
      name: clean(s.businessName) ?? SITE_NAME,
      phone: realNumber(s.phone),
      whatsapp: realNumber(s.whatsapp),
      email: clean(s.email) && !/example\.com$/i.test(s.email) ? s.email.trim() : null,
      address: clean(s.address),
      mapsUrl: clean(s.mapsUrl),
      instagramUrl: clean(s.instagramUrl) ?? INSTAGRAM_URL,
      socialLinks: parseSocialLinks(s.socialLinks),
      hours: parseHours(s.openingHours),
      homepageHeadline: clean(s.homepageHeadline),
      homepageSubheadline: clean(s.homepageSubheadline),
      showSoldCars: s.showSoldCars,
    };
  } catch (err) {
    console.error("[site-info]", err); // a DB hiccup must not take down every page
    return fallback;
  }
});
