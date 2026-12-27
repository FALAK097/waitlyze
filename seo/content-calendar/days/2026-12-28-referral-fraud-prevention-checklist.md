---
title: "Referral Fraud Prevention Checklist for Waitlists"
date: 2026-12-28
day: 1
week: 1
slug: referral-fraud-prevention-checklist
url: /blog/referral-fraud-prevention-checklist
issue: 159
status: scheduled
primary_keyword: "referral fraud prevention"
secondary_keywords: "waitlist fraud, fake referral signups, referral abuse"
tags:
  - Referrals
  - Growth
publish_branch: feat/content-week-1
---

# Day 1: Referral Fraud Prevention Checklist for Waitlists

> [!info] Publication
> **Date:** 2026-12-28 09:00 UTC | **URL:** `/blog/referral-fraud-prevention-checklist` | **Tags:** Referrals, Growth
> **Issue:** #159 | **Branch:** `feat/content-week-1` | **Words:** 1205

## Short answer (TLDR)

Prevent referral fraud by counting credit only after both sides verify, blocking self-referrals and duplicate addresses, rate-limiting IP and device bursts, holding rewards for a review window, and logging every reversal. Automate deterministic checks and keep edge cases reviewable.

## Opening answer block

**Referral fraud prevention starts with proof, not suspicion.** A referral should count only when the inviter is verified, the invited person is a real new subscriber, and the promised action actually happens. Most abusive claims slip through because a program pays on an unverified click or email instead of a confirmed signup.

## Research brief

**Search/AEO intent:** Operational checklist for founders running a referral waitlist

Risk-by-risk checklist covering identity, device/IP velocity, disposable domains, self-referral, review queue, reward holds and test scenarios. Emphasizes proof versus suspicion.

**Primary keyword:** referral fraud prevention
**Secondary keywords:** waitlist fraud, fake referral signups, referral abuse

## Competitor coverage and angle

Waitlister has a direct referral fraud guide. We differentiate with a 12-point control table tied to Waitlyze's review queue, double opt-in, Turnstile, and velocity limits.

**Nearest existing post:** `referral-waitlist-guide` (`/blog/referral-waitlist-guide`). Existing guide explains how fair referral credit works; this is an operational 12-point control and review checklist.

## Article outline (H2 headings)

- What referral fraud looks like on a waitlist
- The 12-point referral fraud prevention checklist
- What to automate vs. what to review manually
- A worked review example
- How to test your controls before launch
- Balance fraud control with real advocates

## Internal links used

- `/features/double-opt-in`
- `/docs/referrals`
- `/blog/referral-reward-tiers-guide`
- `/blog/milestone-referral-program-guide`
- `/tools/referral-reward-calculator`
- `/features/referral-waitlists`

## Primary visual

![[assets/infographics/referral-fraud-prevention-checklist.svg|720]]

- Canonical file: `public/blog/referral-fraud-prevention-checklist/infographic.svg` (1200 x 675 SVG)
- Vault preview copy: `seo/content-calendar/assets/infographics/referral-fraud-prevention-checklist.svg`
- Format: `checklist` | Eyebrow: `REFERRAL TRUST`
- Title: Eight controls that make rewards harder to game
- Alt text is set in the MDX `<ImageZoom>` component.

## External sources verified (2026-12-27)

- No external citations; based on product documentation and general practice.

## Publication checklist

- [x] Draft authored and frontmatter validated
- [x] Original infographic created and XML-validated
- [x] Internal links checked against existing routes
- [x] External citations returned HTTP 200 on 2026-12-27
- [x] Vale prose check passed
- [ ] PR merged to `main`
- [ ] Live URL checked on the scheduled date
- [ ] Indexed / submitted via sitemap or Search Console

## Navigation

- Next: [[days/2026-12-29-waitlist-vs-preorder-vs-private-beta|Day 2: Waitlist vs Pre-Order vs Private Beta: Which First?]]
- Calendar: [[content-calendar]] | Keyword map: [[keyword-map]] | Research: [[competitor-research]]
