# Implementation Task Checklist

## Phase 1 — Design Token Foundation
- [x] Overhaul `globals.css` with Clinical Calm tokens (Ink, Teal, Warm Paper, Mist, Hairline, Sage, Marigold, Brick)
- [x] Update `App.tsx` — remove dark chassis, load Public Sans + Fraunces fonts

## Phase 2 — Patient Mobile App Screens
- [x] Rewrite `TabBar.tsx` — new 6 tabs (Today, Food, Move, Health, Care, Profile), warm theme
- [x] Rewrite `Header.tsx` — warm paper, simple avatar, date subtitle, marigold streak
- [x] Rewrite `TaskCard.tsx` — white cards, hairline border, sage checkmarks
- [x] Rewrite `LoginScreen.tsx` — warm paper, Fraunces wordmark, clean form
- [x] Rewrite `HomeScreen.tsx` → Today Dashboard — priority chips, med card, nutrition/water two-up, move/check-in two-up, care banner
- [x] Rewrite `NutritionScreen.tsx` → Food tab — scan CTA, context modes, warm theme
- [x] Create `MoveScreen.tsx` — weekly strength, today's plan, timer, limitation badge
- [x] Rewrite `VitalsScreen.tsx` → Health tab — provenance tags, longitudinal view
- [x] Create `CareScreen.tsx` — care team card, upcoming visit, messages, education
- [x] Rewrite `ProfileScreen.tsx` — consent cockpit with 4 toggles, access log, export/delete
- [x] Rewrite `PreVisitModal.tsx` — 10 questions, chip-select, progress bar, conditional follow-ups
- [x] Update `RootNavigator.tsx` — new tab routing, import new screens

## Phase 3 — Clinician Command Center
- [x] Rewrite `ClinicianLogin.tsx` — warm paper, clean institutional login
- [x] Rewrite `ClinicianShell.tsx` — role-based sidebar (Doctor vs Coach), warm theme
- [x] Rewrite `page.tsx` — Doctor: roster + detail panel; Coach: follow-up queue, no meds/diagnosis
- [x] Rewrite `visits/[id]/page.tsx` — Doctor Visit Mode with chip selectors, dotted follow-ups

## Phase 4 — Verification
- [x] TypeScript compilation: patient-mobile `tsc --noEmit` → 0 errors
- [x] TypeScript compilation: clinician-web `pnpm build` → 0 errors
- [x] HTTP / endpoint availability verified on both ports (`8081` and `3001` return 200 OK)
