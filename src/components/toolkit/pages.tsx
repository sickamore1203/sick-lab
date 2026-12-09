"use client";

import type { ReactNode } from "react";
import type { KitId, Project } from "@/lib/toolkit/types";
import { DECK_H, DECK_W, DeckSlide, slideTypeLabels } from "./deck";
import { A4, Avatar, BannerCompany, BannerPersonal, ComingSoonDesktop, ComingSoonMobile, CS_DESKTOP, CS_MOBILE, FeedMockup, LI, OnePagerPage, Post, ProfileMockup } from "./kits";

export type Page = { kit: KitId; key: string; label: string; file: string; w: number; h: number; node: ReactNode };

/** Every page of one kit, in order. Index matches Gap.page from defaults.gaps(). */
export function kitPages(p: Project, kit: KitId): Page[] {
  const b = p.brand;
  if (kit === "deck")
    return p.deck.map((s, i) => ({
      kit,
      key: s.id,
      label: `${String(i + 1).padStart(2, "0")} · ${slideTypeLabels[s.type]}`,
      file: `slide-${String(i + 1).padStart(2, "0")}-${s.type}`,
      w: DECK_W,
      h: DECK_H,
      node: <DeckSlide s={s} brand={b} index={i} total={p.deck.length} />,
    }));
  if (kit === "onePager") return [{ kit, key: "a4", label: "One-pager · A4", file: "one-pager-a4", ...A4, node: <OnePagerPage d={p.onePager} brand={b} /> }];
  if (kit === "comingSoon")
    return [
      { kit, key: "desktop", label: "Desktop", file: "coming-soon-desktop", ...CS_DESKTOP, node: <ComingSoonDesktop d={p.comingSoon} brand={b} /> },
      { kit, key: "mobile", label: "Mobile", file: "coming-soon-mobile", ...CS_MOBILE, node: <ComingSoonMobile d={p.comingSoon} brand={b} /> },
    ];
  const li = p.linkedin;
  return [
    { kit, key: "banner-personal", label: "Banner · personal", file: "linkedin-banner-personal", ...LI.bannerPersonal, node: <BannerPersonal d={li} brand={b} /> },
    { kit, key: "banner-company", label: "Banner · company", file: "linkedin-banner-company", ...LI.bannerCompany, node: <BannerCompany d={li} brand={b} /> },
    { kit, key: "avatar-logo", label: "Avatar · logo", file: "linkedin-avatar-logo", ...LI.avatar, node: <Avatar brand={b} variant="logo" /> },
    { kit, key: "avatar-mark", label: "Avatar · monogram", file: "linkedin-avatar-monogram", ...LI.avatar, node: <Avatar brand={b} variant="mark" /> },
    { kit, key: "post-announce", label: "Post · announce", file: "linkedin-post-announce", ...LI.post, node: <Post d={li.announce} brand={b} kind="announce" /> },
    { kit, key: "post-stat", label: "Post · stat", file: "linkedin-post-stat", ...LI.post, node: <Post d={li.stat} brand={b} kind="stat" /> },
    { kit, key: "post-quote", label: "Post · quote", file: "linkedin-post-quote", ...LI.post, node: <Post d={li.quote} brand={b} kind="quote" /> },
    { kit, key: "mock-feed", label: "Mockup · feed", file: "linkedin-mockup-feed", ...LI.feed, node: <FeedMockup d={li} brand={b} /> },
    { kit, key: "mock-profile", label: "Mockup · profile", file: "linkedin-mockup-profile", ...LI.profile, node: <ProfileMockup d={li} brand={b} /> },
  ];
}
