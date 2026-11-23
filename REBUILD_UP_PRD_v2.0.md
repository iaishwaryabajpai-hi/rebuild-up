# Product Requirements Document (PRD) — Rebuild Up Landing & Ordering System

## 1. Executive Summary
Rebuild Up is a clinical metabolic weight-care ecosystem. This document defines the requirements for a high-performance web platform that bridges the gap between clinical endocrinology and at-home habit formation. The platform enables direct clinical intake, secure membership ordering, and 2-way clinician/patient communication.

## 2. Product Objectives
- **Core Goal**: Provide an urgent, high-performance web interface for patients to initiate medical weight-care protocols.
- **Brand Identity**: "Metabolic Precision" — moving from "luxury lifestyle" to "clinical intelligence."
- **Ordering**: Enable direct-to-patient ordering of prescription-grade protocols (GLP-1 + Nutrition).

## 3. User Requirements (The "Metabolic Precision" Flow)
1. **Discovery**: Hero section must clearly articulate clinical rationale (Sarcopenia Defense).
2. **Education**: 4-pillar layout explaining GLP-1, Nutrition, Metabolic Health, and Longevity.
3. **Ordering**:
   - Tiered membership selection.
   - Pincode-based care team routing.
   - Secure authorization for doctor video consultations.
4. **Onboarding**: Instant transition from order payment to clinical intake.

## 4. Technical Design Specifications
- **Frontend**: Next.js (App Router), `next/image` for optimized editorial photography, client-side state for the checkout drawer.
- **Backend**: NestJS for order state machines.
- **Data Model**:
  - `User`: Roles for Patient, Clinician.
  - `Order`: Status enum (`PENDING`, `AUTHORIZED`, `DISPATCHED`, `COMPLETED`).
  - `CarePlan`: Immutable links to clinical protocol version.
- **Design Tokens (CSS Variables)**:
  - Base: `#0A0A0A`
  - Primary: `#063A26`
  - Accent (Active): `#00FF88`
  - Type: Geometric Sans (*Inter* equivalent) + Monospace (*JetBrains Mono*).

## 5. Implementation Roadmap
- [x] Phase 1: Brand & Visual Identity Refresh.
- [x] Phase 2: Checkout Drawer Integration.
- [x] Phase 3: Backend Order Routing & Payment Gateway Linkage.
- [x] Phase 4: Clinician EHR Portal Integration (Verification).
