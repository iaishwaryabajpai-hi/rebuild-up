# REBUILD UP® — Production Website PRD v4.0
**For handing to any LLM or engineering team. Build a real, fully working product, not a demo.**

---

## 0. Instructions to the Builder (read first)

You are building a **production e-health commerce platform**, not a prototype. These rules override everything else:

1. **No mocks, stubs, simulated flows, or hardcoded fake data in production code paths.** No fake OTP timers, fake QR codes, fake press logos, fake doctors, fake DEXA results, fake testimonials. Where a third-party service is needed, integrate the real SDK/API behind an environment variable. Provide a sandbox/test mode through config, never through fake code.
2. **Every button, form, and link must work end to end**: it persists to the database, triggers the correct side effects (email/SMS/webhook), and updates the UI state.
3. **Seed data is allowed only in the dev/staging seed script**, clearly labelled, and never shown on production.
4. **Build in vertical slices** (Section 15). After each slice, the flow must run end to end before moving on.
5. Deliver: source code, `.env.example`, Prisma migrations, seed script, Dockerfile + docker-compose, README with setup/deploy steps, an OpenAPI spec, and automated tests.
6. If something requires a real-world license, credential, or contract (pharmacy license, courier account, doctor registrations), build the integration and admin tooling for it, and list it in `docs/GO_LIVE_CHECKLIST.md`. Do not fake it.

---

## 1. Product Overview

**REBUILD UP** is an India-based, clinician-led metabolic health platform. A patient can:

1. Discover the program on the website
2. Complete a medical intake
3. Consult a verified human doctor by video (or choose a nearby in-person doctor/clinic)
4. Receive a prescription if clinically appropriate
5. Pay and order prescribed medication plus the nutrition product
6. Receive cold-chain delivery with live tracking
7. Get nurse home onboarding
8. Track progress, reorder, and chat with the care team

**Business model:** Subscription program (medication + nutrition + nurse visit + care access) plus standalone nutrition product sales (no prescription needed).

**Core loop:** ASSESS → CONSULT → PRESCRIBE → PAY → DISPATCH → DELIVER → ONBOARD → TRACK → REFILL

---

## 2. Regulatory and Compliance Requirements (non-negotiable, design-level)

GLP-1 drugs (Semaglutide/Tirzepatide) are prescription-only (Schedule H) in India. The system must enforce this in code, not just in copy:

- **No payment capture for prescription items before a valid prescription exists.** Use a **payment authorization hold or pay-after-approval model**: the patient pays only after the doctor approves and the prescription is issued. (If the gateway only supports capture, charge a consultation fee up front and charge medication after approval.)
- **Prescription gate:** Rx items cannot be added to a shippable order without a linked, valid, unexpired prescription issued by a registered doctor on the platform.
- **Telemedicine compliance:** Follow the NMC Telemedicine Practice Guidelines (2020). Capture patient consent, doctor registration number (NMC/State Medical Council), and maintain consultation records. Doctors must be verified by an admin before they can consult.
- **Licensed pharmacy fulfillment:** Dispensing must be tied to a licensed pharmacy (`Pharmacy` entity with drug license number, GSTIN). Orders are fulfilled by the pharmacy's pharmacist, who verifies the prescription before dispatch.
- **Advertising rules:** Do not name prescription drugs in public marketing copy or ads. Public landing pages describe a "doctor-led metabolic program." Drug names appear only post-login in clinical contexts. Include a legal review hook (`CMS content approval` flag).
- **Claims:** All statistics, testimonials, outcomes, and press mentions must come from admin-managed content with a **source/citation field and an approval flag**. The frontend can only render approved items. The build ships with no unsourced claims.
- **Data protection:** DPDP Act 2023 compliance with explicit consent capture, data export, deletion request flow, and a privacy policy and grievance officer page.
- **Payments:** PCI-DSS via Razorpay hosted checkout/Elements only. Never touch raw card data.
- **Eligibility screening:** The intake must hard-block or flag contraindications (pregnancy, personal/family history of medullary thyroid carcinoma or MEN2, history of pancreatitis, type 1 diabetes, age < 18, and so on) and route those to doctor review or decline.

---

## 3. User Roles

| Role | Capabilities |
|---|---|
| **Visitor** | Browse, search, buy OTC nutrition products as guest or account |
| **Patient** | Intake, consults, prescriptions, orders, tracking, progress logs, chat, billing, refills |
| **Doctor** | Availability, consult queue, video consult, EHR notes, prescribe/reject, follow-ups, earnings |
| **Nurse** | Visit schedule, patient address/route, visit checklist and notes, injection training log |
| **Pharmacist** | Rx verification queue, inventory, pack and dispatch, batch/expiry capture |
| **Support Agent** | Tickets, order lookup, refund initiation (with limits) |
| **Admin / Super Admin** | Everything: users, doctor verification, catalog, pricing, coupons, content CMS, reports, refunds, audit logs |

Implement RBAC with permission checks in the API layer (not just UI hiding).

---

## 4. Tech Stack (use exactly this unless impossible)

- **Frontend:** Next.js 14+ (App Router), TypeScript, Tailwind CSS, shadcn/ui, React Query, Zod, React Hook Form
- **Backend:** Next.js route handlers or a separate NestJS API (preferred for scale). All inputs validated with Zod.
- **DB:** PostgreSQL + **PostGIS** (geo queries), Prisma ORM
- **Cache/Queues:** Redis + BullMQ (emails, webhooks, reminders, cron)
- **Auth:** Phone OTP (MSG91 or Twilio Verify) + email magic link; session via secure httpOnly cookies (NextAuth/Auth.js or Lucia); OTP rate limiting and lockout
- **Payments:** Razorpay (Orders API, Checkout, webhooks, refunds, subscriptions/e-mandate for monthly plans)
- **Video consults:** Daily.co, 100ms, or Twilio Video (room per appointment, tokens generated server-side, waiting room)
- **Maps/Geo:** Google Maps Platform (Places, Geocoding, Distance Matrix) **or** Mapbox. Nearest search is done in PostGIS (`ST_DWithin`, `ST_Distance`).
- **Search:** Meilisearch or Typesense (products, FAQs, articles, doctors, clinics) with typo tolerance
- **Logistics:** Shiprocket / Delhivery / Blue Dart cold-chain API (create shipment, AWB, tracking webhook, serviceability by pincode). Abstract behind a `CourierProvider` interface.
- **Notifications:** Email (Resend/SES), SMS (MSG91), WhatsApp (Meta Cloud API/Gupshup), web push. All via a template system with event triggers.
- **Storage:** S3-compatible (prescriptions, reports, invoices, KYC docs) with signed URLs and server-side encryption
- **PDF:** Server-side invoice and prescription PDFs (React-PDF or Puppeteer)
- **Observability:** Sentry, structured logs, health endpoints, audit log table
- **Infra:** Docker, GitHub Actions CI (lint, typecheck, test, build), deployable to AWS/Vercel+managed DB

---

## 5. Design System

Keep the luxury editorial look:

| Token | Hex |
|---|---|
| emerald-950 | #031F14 |
| emerald-900 | #063A26 |
| emerald-500 | #29AC7A |
| cream-50 | #FAF8F5 |
| travertine-100 | #F5F1EB |
| gold-500 | #C6A767 |
| obsidian-950 | #040805 |

- **Fonts:** Playfair Display for headlines (italic accent word), Plus Jakarta Sans for UI
- Mobile-first, 48px touch targets, WCAG 2.1 AA, dark-emerald hero with cream pill CTAs
- Real photography/video assets are supplied by the client. Use a placeholder image component with an admin-uploadable replacement slot, never AI-looking fake product shots presented as real.

---

## 6. Sitemap and Pages (every page fully functional)

**Public**
- `/` Landing page: hero with 2 variants (A/B via feature flag and analytics), trust section (admin-managed, sourced), how it works (6 steps), program pillars, pricing plans with checkout CTA, doctor faculty (pulled from verified doctors in the DB), results (admin-approved, cited), FAQ, final CTA, footer with legal and grievance info
- `/products`, `/products/[slug]` catalog and detail (reviews only from verified purchasers)
- `/program` care protocol
- `/science` articles from CMS with cited references
- `/doctors`, `/doctors/[slug]` public profiles (registration number, qualifications, languages, availability)
- `/find-care` nearest doctor/clinic search (Section 8)
- `/search` global search
- `/blog`, `/faq`, `/contact`, `/about`
- `/legal/*` terms, privacy, refund, shipping, telemedicine consent, grievance

**Auth:** `/login`, `/signup` (phone OTP, email optional)

**Patient dashboard (`/account`)**
- Overview (next action card: complete intake, pay, join consult, track order, log weight)
- `/account/intake`
- `/account/consults` (upcoming/past, join video, reschedule/cancel, notes summary)
- `/account/prescriptions` (download PDF)
- `/account/orders`, `/account/orders/[id]` (tracking timeline)
- `/account/subscriptions` (pause/skip/cancel/change dose with doctor approval)
- `/account/billing` (invoices, payments, refunds, saved payment methods via Razorpay tokenization)
- `/account/progress` (weight, waist, photos, side-effect log, charts)
- `/account/messages` (secure chat with care team)
- `/account/addresses`, `/account/profile`, `/account/privacy` (consents, data export, delete request)
- `/account/support` (tickets)

**Doctor portal (`/doctor`):** availability calendar, consult queue, video room, EHR (patient history, intake answers, vitals, notes), e-prescription builder, follow-up scheduler, earnings and payouts view

**Nurse portal (`/nurse`):** assigned visits, route/maps link, checklist (identity verification, dose verification, injection demo, patient sign-off), notes and photos, mark complete

**Pharmacy portal (`/pharmacy`):** Rx verification queue, approve/reject with reason, inventory with batch and expiry, packing slip, courier booking, dispatch

**Admin (`/admin`):** dashboard KPIs, users, doctor/nurse onboarding and verification, orders, consults, refunds, catalog/pricing/coupons, CMS (landing content, FAQs, articles, claims and testimonials approval), serviceable pincodes, courier settings, notification templates, feature flags, reports and CSV export, audit log

---

## 7. Core Flows (state machines)

### 7.1 Program Purchase Flow (Rx)
```
Landing CTA → Signup (OTP) → Intake (multi-step, autosave) 
→ Eligibility screen (auto-flag) → Pay consultation fee (or hold) 
→ Book slot (doctor auto-assign or choose) → Video consult 
→ Doctor decision:
     APPROVE → prescription issued → patient pays/confirms plan (or hold captured)
             → Pharmacist verifies Rx → Pack → Courier pickup (cold-chain) 
             → In transit → Delivered → Nurse visit scheduled → Visit completed 
             → Monthly follow-up / refill cycle
     REJECT  → auto refund of held/paid amount (consult fee policy configurable) 
             → reason shown to patient with alternative guidance
```

**Order statuses:** `CART`, `PENDING_PAYMENT`, `PAID`, `AWAITING_INTAKE`, `AWAITING_CONSULT`, `CONSULT_COMPLETED`, `RX_APPROVED`, `RX_REJECTED`, `PHARMACIST_REVIEW`, `PACKED`, `DISPATCHED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `DELIVERY_FAILED`, `RETURNED`, `CANCELLED`, `REFUNDED`, `NURSE_VISIT_SCHEDULED`, `COMPLETED`.
Transitions are enforced in a single `OrderStateMachine` service. Illegal transitions throw, and every transition writes an `OrderEvent` row (actor, timestamp, metadata) and fires notifications.

### 7.2 OTC Nutrition Flow
Add to cart → address and pincode serviceability check → coupon → GST-inclusive total → Razorpay payment → webhook-confirmed → dispatch → tracking → delivery → review invite.

### 7.3 Subscription/Refill
Monthly cycle created on approval. 5 days before refill: doctor review task and patient check-in questionnaire (side effects, weight). If the doctor approves, charge via Razorpay e-mandate/subscription, then dispatch. Support pause, skip, and cancel. Dose changes need doctor approval.

---

## 8. Feature Specifications

### 8.1 Nearest Doctor / Clinic Search (`/find-care`)
- Input: "use my location" (browser geolocation), or an address/pincode via Places Autocomplete
- Filters: mode (video / in-clinic / home visit), specialty (endocrinology, bariatric, nutrition, general), language, gender, availability (today/this week), fee range, rating
- Backend: `Doctor` and `Clinic` have `location geography(Point,4326)`. Query:
  `ST_DWithin(location, ST_MakePoint(lng,lat)::geography, radius)` ordered by distance, paginated, with radius expansion (5 → 10 → 25 → 50 km) if results are thin
- Result card: photo, name, registration number (verified badge), distance, next available slot, fee, "Book now"
- Map and list split view, with markers and clustering; mobile has a bottom-sheet list
- Booking: pick a slot (respecting doctor timezone/availability and buffer), hold slot for 10 minutes (Redis lock), pay the fee, then confirmation by SMS/email/WhatsApp with a calendar `.ics` file
- Video doctors appear regardless of distance. In-clinic only appears when within radius.

### 8.2 Order Tracking
- Courier webhooks update `Shipment` and `ShipmentEvent`. A polling fallback job runs every 15 min for active shipments.
- UI timeline: Order placed → Prescription approved → Pharmacist verified → Packed → Picked up → In transit → Out for delivery → Delivered (with ETA, AWB, courier link, and temperature-assurance notes if the courier provides logger data)
- Notifications at each milestone (SMS/WhatsApp/email, user-configurable)
- Delivery OTP confirmation where the courier supports it. Failed delivery triggers a reschedule flow.
- Public tracking lookup `/track` (order number + phone OTP)

### 8.3 Billing, Invoicing, Refunds
- GST-compliant invoice PDF per paid order (invoice number series, GSTIN, HSN/SAC codes, CGST/SGST/IGST logic by state, pharmacy details on medication invoices)
- Payment methods via Razorpay: UPI (intent + QR via Razorpay), cards, netbanking, wallets, EMI
- Webhook handlers (`payment.captured`, `payment.failed`, `refund.processed`, `subscription.*`) are **idempotent** (event ID dedupe table) and **signature-verified**
- Never trust client success callbacks. Order state moves only on a verified webhook or a server-side verify call.
- Refund policy engine: full refund on Rx rejection, partial or conditional per policy, with admin/support initiation through the Razorpay refund API and status tracking
- Coupons: percentage/flat, min cart, per-user limit, expiry, applicable SKUs, usage logs
- Billing page: all invoices, payment history, failed payment retry, update payment method

### 8.4 Search
- Global search bar (⌘K): products, doctors, articles, FAQs, clinics, with typo tolerance and filters
- Index synced via DB hooks/queue. Logs queries and zero-result queries to analytics.
- In-account search: orders by number/product, messages, and so on

### 8.5 Intake and EHR
- Multi-step form with autosave and resume. Questions are admin-configurable (versioned schema).
- Captures: demographics, height/weight (BMI auto-calc), conditions, medications, allergies, pregnancy status, family history, prior GLP-1 use, eating patterns, labs upload (PDF/image)
- Rules engine flags contraindications (`BLOCK`, `DOCTOR_REVIEW`, `OK`)
- Doctor sees the structured summary with flagged items highlighted
- Consent records (telemedicine, data processing, treatment) stored with timestamp, IP, and version

### 8.6 Video Consultation
- Room created at booking. Patient and doctor join via authenticated, time-bound tokens. Waiting room, reconnect handling, and a fallback audio/phone option.
- No-show handling (doctor and patient) with reschedule/refund rules
- Optional recording is OFF by default and requires explicit consent
- Post-consult: doctor completes notes, decision, and prescription within the portal

### 8.7 E-Prescription
- Structured: drug, strength, dose, titration schedule, duration, instructions, doctor registration number, digital signature, QR verification URL
- PDF generated and stored. Linked to the order. Expiry date enforced.
- Pharmacist can see and verify before packing.

### 8.8 Nurse Home Visits
- Auto-schedule after delivery based on the patient's preferred slot and nurse availability and geography (PostGIS nearest nurse)
- Reminders, a nurse checklist, and patient e-signature. Reschedule and missed-visit flow.

### 8.9 Progress Tracking
- Weight, waist, side-effect, and protein-intake logs. Charts and trends, plus optional progress photos (private).
- Data feeds the doctor's follow-up view. **Show only the patient's own real data. No simulated outcome calculators presented as predictions.** If a calculator is included on the landing page, label it clearly as an "illustrative estimate based on published clinical trial averages" with citations, and have it approved via the CMS flag.

### 8.10 Messaging and Support
- Secure patient↔care-team chat (WebSocket or polling), file attachments, read receipts, and escalation to a doctor
- Support ticket system with SLA timers. 24/7 hotline number from config (do not invent a number).

### 8.11 Notifications
Event-driven templates (editable in admin), channel preferences, and quiet hours. Events include OTP, booking confirmed/reminder (24h, 1h), consult starting, Rx issued/rejected, payment success/failed, refund, packed, dispatched, out for delivery, delivered, nurse visit reminders, refill due, weight-log nudges.

---

## 9. Data Model (Prisma, minimum entities)

`User, Profile, Address, Consent, IntakeForm(version), IntakeResponse, Doctor, DoctorAvailability, Clinic, Nurse, Pharmacy, PharmacistUser, Appointment (mode, slot, videoRoomId, status), ConsultNote, Prescription, PrescriptionItem, Product, ProductVariant, InventoryBatch (batchNo, expiry, qty, pharmacyId), Cart, CartItem, Order, OrderItem, OrderEvent, Payment, Refund, Invoice, Coupon, CouponRedemption, Subscription, SubscriptionCycle, Shipment, ShipmentEvent, ServiceablePincode, NurseVisit, ProgressLog, Message, Thread, Ticket, TicketMessage, Review, Article, FaqItem, ContentClaim (text, source, approved), Notification, NotificationTemplate, WebhookEvent (dedupe), AuditLog, FeatureFlag`.

Rules: soft deletes for clinical data, `createdAt/updatedAt` everywhere, indexes on foreign keys and on `location` (GiST), field-level encryption for sensitive PII/health fields, row-level access checks in the service layer.

---

## 10. API Surface (REST, versioned `/api/v1`, OpenAPI documented)

Auth (`/auth/otp/send`, `/auth/otp/verify`, `/auth/logout`), Catalog, Search, Cart, Checkout (`/checkout/create-order`, `/checkout/verify`), Webhooks (`/webhooks/razorpay`, `/webhooks/courier`, `/webhooks/video`), Intake, Appointments (slots, book, cancel, reschedule), Doctors/Clinics (geo search), Prescriptions, Orders (list, detail, events, cancel), Shipments/Tracking, Subscriptions, Billing/Invoices, Progress, Messages, Tickets, Notifications prefs, Admin CRUD for all entities, Pharmacy, Nurse.

All endpoints: authN/authZ, Zod validation, rate limiting, consistent error format `{code, message, details}`, pagination, and idempotency keys on payment/order creation.

---

## 11. Security Requirements

- TLS everywhere, HSTS, CSP, secure and SameSite cookies, CSRF protection
- OTP rate limiting (per phone/IP), brute-force lockout, device/session list
- AES-256 encryption at rest for PII and health data (KMS-managed keys), signed URLs for documents (short expiry)
- Audit log for every access to clinical records and every admin action
- OWASP Top 10 mitigations, dependency scanning, secrets only via env/secret manager
- Backups (daily, tested restore), and a DR plan documented
- Role-scoped access: a doctor sees only assigned patients, a nurse sees only the visit-related info

---

## 12. Non-Functional Requirements

- LCP < 2.0s on 4G, CLS < 0.05, INP < 200ms. Image optimization, route-level code splitting, and ISR/SSG for marketing pages.
- Availability 99.9%. Horizontal scalability, stateless app servers, and background jobs in workers.
- Accessibility WCAG 2.1 AA, i18n-ready (English first, Hindi next), and SEO (metadata, sitemap.xml, JSON-LD for Organization/Product/FAQ/Physician).
- Analytics: GA4 plus server-side events for the funnel (landing → signup → intake → consult booked → paid → delivered), with cookie consent banner.
- Test coverage: unit tests for the state machine, pricing/tax, and eligibility rules. Integration tests for payment webhooks (signature + idempotency). E2E (Playwright) for the full purchase, consult, delivery, and refund flows.

---

## 13. Environment Variables (must be in `.env.example`)

`DATABASE_URL, REDIS_URL, NEXTAUTH_SECRET, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, MSG91_AUTH_KEY, WHATSAPP_TOKEN, RESEND_API_KEY, VIDEO_PROVIDER_KEY/SECRET, GOOGLE_MAPS_API_KEY, S3_ENDPOINT/BUCKET/KEY/SECRET, MEILI_HOST/KEY, COURIER_PROVIDER, COURIER_API_KEY, SENTRY_DSN, ENCRYPTION_KEY, APP_URL`

---

## 14. Business Configuration (admin-editable, not hardcoded)

Plans and pricing (starting reference: Starter ₹9,999/mo; Nutrition pouch ₹3,499; 3-month plan ₹25,497), GST rates, consultation fee, refund rules, serviceable pincodes, cold-chain cities, doctor fee split, slot length and buffer, coupon rules, and legal text versions.

---

## 15. Build Order (vertical slices, each must work end to end)

1. **Foundation:** repo, CI, DB schema, auth (OTP), RBAC, design system, CMS basics
2. **Catalog and OTC purchase:** products, cart, pincode check, Razorpay payment and webhooks, invoice PDF, order + tracking via courier integration
3. **Intake and doctor consult:** intake, eligibility, doctor onboarding and verification, availability, booking with slot locking, video room, consult notes
4. **Prescription and Rx order:** e-Rx, pharmacist verification, hold/capture or pay-after-approval, rejection refund path
5. **Fulfilment and tracking:** pharmacy portal, batch/expiry, courier cold-chain booking, tracking UI and notifications
6. **Nearest doctor/clinic search:** PostGIS, maps UI, filters, booking
7. **Nurse visits, subscriptions/refills, progress tracking, messaging, support**
8. **Landing page and CMS-driven content**, plus search, SEO, and analytics
9. **Admin reports, audit, hardening, load tests, E2E tests, go-live checklist**

---

## 16. Definition of Done (acceptance criteria)

A reviewer must be able to do all of the following on a deployed staging environment using only the UI:

- Sign up by phone OTP, complete the intake, be flagged or cleared, book a consult with a nearby or video doctor, and join the video call
- As the doctor, approve and issue an e-prescription (PDF with a verifiable QR)
- As the patient, pay via a real Razorpay test-mode UPI/card flow. The order advances only on the verified webhook.
- As the pharmacist, verify the Rx and dispatch with a real courier-sandbox AWB. Tracking updates appear in the patient UI via webhook events.
- Receive the correct SMS/email/WhatsApp at each stage and download a GST invoice
- Have the nurse visit scheduled and completed, log progress, and see charts
- Reject a prescription as a doctor and see the automatic refund reach "processed" status
- Buy the OTC nutrition product as a guest with no Rx gate, and track it
- Search the nearest doctors by location and by pincode, and find products, FAQs, and articles through global search
- Have an admin manage every piece of content, price, coupon, user, and order, with all actions visible in the audit log
- `npm run build`, lint, typecheck, unit tests, and Playwright E2E all pass in CI, with the README enabling a fresh setup in under 30 minutes
