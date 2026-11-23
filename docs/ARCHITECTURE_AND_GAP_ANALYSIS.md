# REBUILD UP® — Architecture & Gap Analysis (PRD v4.0 Alignment)

## 1. Current Codebase Assets vs. PRD v4.0

The workspace currently houses an extensive Turborepo monorepo with multiple functional applications and shared packages:

| Component | Location | Current State | PRD v4.0 Requirements | Action Items |
| :--- | :--- | :--- | :--- | :--- |
| **Public Web App** | `apps/web` | Next.js 14 App Router, luxury editorial hero with dual variants, checkout page, product pages, unboxing view. | Real Razorpay payment capture (no simulated timers/QRs), dynamic catalog from DB, real search, authenticated patient dashboard (`/account`), doctor search (`/find-care`). | Refactor hero to pull from CMS claims table, integrate official Razorpay Elements/Checkout with server webhook confirmation, build authenticated `/account` portal. |
| **API Backend** | `apps/api` | NestJS 10, Prisma ORM, BullMQ, ioredis, JWT auth, patient/medication/visit/care-plan modules. | Add PostGIS geo queries (`ST_DWithin`), Razorpay webhook signature verification + deduplication, order state machine, e-prescription engine, courier integration. | Extend Prisma schema with PRD v4.0 entities, add OrderStateMachine, CourierProvider adapter, and Razorpay webhook handlers. |
| **Clinician Web** | `apps/clinician-web` | React dashboard for doctors. | Doctor consultation queue, EHR history, e-prescription generator, follow-up scheduler, video room. | Connect to NestJS API for real-time video consults and e-prescription signing. |
| **Admin Web** | `apps/admin-web` | React admin portal. | Doctor/nurse onboarding and verification, catalog/pricing, claims CMS approval, courier management, audit logs. | Add verification flow for doctors/nurses with NMC credential uploads and CMS claims manager. |
| **Mobile App** | `apps/patient-mobile` | React Native / Expo patient app. | Patient intake, visit tracking, 2-way doctor chat, injection guides. | Maintain parity with `/account` web endpoints. |
| **Infrastructure** | `docker-compose.rebuildup-full.yml` | PostgreSQL 16 (pgvector), Redis 7, MinIO S3. | Enable PostGIS extension for spatial queries (`location geography(Point,4326)`). | Ensure PostGIS extension is loaded in PostgreSQL container. |

---

## 2. The 9 Vertical Slices Execution Plan (PRD v4.0 Section 15)

```
┌────────────────────────────────────────────────────────────────────────┐
│                      VERTICAL SLICE ROADMAP                            │
│  Slice 1: Foundation & PostGIS Schema                                  │
│  Slice 2: Catalog & Real OTC E-Commerce (Razorpay Webhooks + Invoicing)│
│  Slice 3: Medical Intake & Video Consult Booking                       │
│  Slice 4: E-Prescription & Pharmacy Verification Gateway               │
│  Slice 5: Cold-Chain Logistics & Live Tracking                         │
│  Slice 6: PostGIS Nearest Doctor & Clinic Search (/find-care)          │
│  Slice 7: Nurse Home Visits & Patient Dashboard (/account)             │
│  Slice 8: CMS-Driven Landing Page & Search (No Unsourced Claims)       │
│  Slice 9: Admin Auditing, CI/CD, and Production Hardening              │
└────────────────────────────────────────────────────────────────────────┘
```

### Slice 1: Foundation (In Progress)
- [x] Ingest Master PRD v4.0 and document compliance requirements.
- [x] Establish `docs/GO_LIVE_CHECKLIST.md` for offline licensing and commercial contracts.
- [ ] Update Prisma schema with PRD v4.0 entities: `Product`, `Order`, `OrderItem`, `Payment`, `Refund`, `Invoice`, `Doctor`, `Clinic`, `Nurse`, `Pharmacy`, `Shipment`, `ContentClaim`, `WebhookEvent`.
- [ ] Configure PostGIS spatial indexing for clinic/doctor locations.
- [ ] Generate migrations and seed scripts.

### Slice 2: Catalog & OTC Purchase
- [ ] Connect `/products` catalog to database models.
- [ ] Implement cart, address validation, and pincode serviceability check.
- [ ] Connect Razorpay Orders API with server-side signature verification.
- [ ] Implement idempotent webhook receiver (`payment.captured`, `payment.failed`, `refund.processed`).
- [ ] Generate automated GST-compliant PDF invoices.

### Slice 3: Intake & Doctor Consult
- [ ] 3-minute multi-step clinical intake with autosave.
- [ ] Contraindication rules engine (`BLOCK`, `DOCTOR_REVIEW`, `OK`).
- [ ] Telemedicine consent logging (timestamp, IP, version).
- [ ] Doctor slot booking with Redis 10-minute hold lock.
- [ ] Video consultation integration (Daily.co / Twilio Video).

### Slice 4: E-Prescription & Pharmacy Gateway
- [ ] Doctor e-prescription builder with digital signature and QR verification URL.
- [ ] Pre-authorization payment hold: payment captured ONLY after doctor approval.
- [ ] 100% automated refund trigger if doctor rejects or patient is contraindicated.
- [ ] Licensed Pharmacy verification portal for pharmacist sign-off before dispatch.

### Slice 5: Cold-Chain Logistics & Live Tracking
- [ ] Abstracted `CourierProvider` interface (Blue Dart / Delhivery / Shiprocket).
- [ ] AWB generation and temperature telemetry webhook logging.
- [ ] Customer tracking page `/track` and milestone notifications (SMS/WhatsApp).

### Slice 6: PostGIS Nearest Doctor & Clinic Search
- [ ] `/find-care` interactive search with Google Places / browser geolocation.
- [ ] PostGIS `ST_DWithin` spatial query with radius expansion (5km → 50km).
- [ ] Doctor and clinic profile cards with NMC registration badges.

### Slice 7: Nurse Visits & Patient Dashboard
- [ ] PostGIS nurse dispatch assignment.
- [ ] Nurse mobile checklist and dual-signature verification.
- [ ] Patient portal `/account` for progress logs, prescriptions, and orders.

### Slice 8: CMS-Driven Landing Page & Search
- [ ] Editorial hero matching reference mockups (Variant 1 & Variant 2).
- [ ] CMS claims approval: zero unsourced statistics or fake testimonials rendered.
- [ ] Global search (⌘K) with typo tolerance.

### Slice 9: Auditing & Production Hardening
- [ ] Full audit logging for clinical access and admin actions.
- [ ] Automated Playwright E2E test suite.
- [ ] OpenAPI spec generation and Dockerfile validation.
