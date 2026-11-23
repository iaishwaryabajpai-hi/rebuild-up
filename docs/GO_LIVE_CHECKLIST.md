# REBUILD UP® — Go-Live & Production Compliance Checklist
*Document Version: 1.0 | Status: Active Pre-Flight Checklist | Jurisdiction: Republic of India*

This document tracks all external real-world regulatory licenses, credentials, commercial contracts, and third-party production credentials required to deploy the REBUILD UP platform.

---

## 1. Regulatory & Clinical Accreditation (India / CDSCO / NMC)

| Item | Requirement | Verification Method | Code & Platform Impact | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Licensed Pharmacy Partner** | Form 20 / 20B / 21 / 21B Retail Drug License issued under Drugs and Cosmetics Rules, 1945. | Valid Drug License certificate, Pharmacy GSTIN, Pharmacist registration certificate. | Required in `Pharmacy` entity. Prescription orders must be digitally verified and dispatched by registered pharmacist. | **Pending Offline Execution** |
| **Doctor NMC / State Registrations** | National Medical Commission (NMC) or State Medical Council registration for all consulting physicians. | Physical copy of MBBS/MD/DM registration, identity proof, and active medical council certificate. | Stored in `Doctor` entity. Admin verification required before doctor can accept consults or issue prescriptions (`isVerified = true`). | **Admin Tooling Ready** |
| **Telemedicine Practice Compliance** | Adherence to the Board of Governors (BoG) NMC Telemedicine Practice Guidelines (March 25, 2020). | Telemedicine training completion certificate for all platform physicians. | Explicit patient digital consent capture before video consult; prescription format compliance. | **Built into Intake & Video Flow** |
| **Registered Nurse Verification** | State Nursing Council registration for all home visit nurses. | Nursing council registration number and background check. | Stored in `Nurse` entity. Required before nurse can receive route dispatches. | **Admin Tooling Ready** |
| **DPDP Act 2023 Compliance** | Digital Personal Data Protection Act compliance. | Appointed Grievance Officer, bilingual privacy notice, explicit consent logging. | Data export endpoint, account deletion request flow, and grievance officer page at `/legal/grievance`. | **Code Architecture Ready** |

---

## 2. Commercial Gateways & API Accounts

| Service | Commercial Agreement | Environment Variables | Sandbox / Production Setup | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Razorpay Payment Gateway** | Merchant account with active Healthcare & Telemedicine category approval for prescription/wellness sales. | `RAZORPAY_KEY_ID`<br>`RAZORPAY_KEY_SECRET`<br>`RAZORPAY_WEBHOOK_SECRET` | Active in Test Mode (`rzp_test_...`). Live activation requires submitted drug license & clinical MoUs. | **Test Mode Active / Ready for Live Key** |
| **Cold-Chain Logistics Provider** | Commercial API contract with cold-chain couriers (Blue Dart Apex / Delhivery Cold / Shiprocket Cold-Chain) for validated 2°C–8°C insulated parcel transit. | `COURIER_PROVIDER`<br>`COURIER_API_KEY`<br>`COURIER_API_SECRET` | Abstracted behind `CourierProvider` interface. Webhook receiver handles live temperature status & AWB events. | **Integration Abstracted** |
| **Transactional SMS / OTP Provider** | DLT (Distributed Ledger Technology) registration in India with approved SMS headers and templates (MSG91 or Twilio Verify). | `MSG91_AUTH_KEY`<br>`MSG91_SENDER_ID`<br>`MSG91_DLT_TEMPLATE_ID` | Implemented behind phone OTP auth service with local dev bypass fallback. | **Adapter Configured** |
| **WhatsApp Business API** | Meta Cloud API or Gupshup/Wati verified enterprise account with approved utility and appointment templates. | `WHATSAPP_TOKEN`<br>`WHATSAPP_PHONE_NUMBER_ID` | Handled via BullMQ notification worker. | **Worker Queued** |
| **Transactional Email** | Resend or AWS SES with verified domain DKIM, SPF, and DMARC records for `@rebuildup.in`. | `RESEND_API_KEY`<br>`EMAIL_FROM` | Configured with React-Email transactional templates. | **Adapter Configured** |
| **Telehealth Video Infrastructure** | Daily.co, 100ms, or Twilio Video account with WebRTC room creation and token authorization. | `VIDEO_PROVIDER_KEY`<br>`VIDEO_PROVIDER_SECRET` | Server-side token generation with patient/doctor room segregation. | **Adapter Configured** |
| **Cloud Storage (S3 / MinIO)** | AWS S3 or MinIO S3-compatible bucket with KMS AES-256 server-side encryption for health records. | `S3_ENDPOINT`<br>`S3_BUCKET`<br>`S3_ACCESS_KEY`<br>`S3_SECRET_KEY` | Configured with short-lived presigned download URLs (15-min expiry). | **MinIO Dockerized / S3 Ready** |

---

## 3. Marketing & Legal Governance

| Item | Requirement | Verification Action | Status |
| :--- | :--- | :--- | :--- |
| **Schedule H Prescription Drug Advertising** | Strict prohibition on naming prescription molecules (Semaglutide / Tirzepatide) in public ads or unauthenticated landing pages. | All public marketing references "clinician-guided metabolic pharmacotherapy" only; drug names appear strictly post-login and inside doctor consults. | **Enforced in Code & CMS** |
| **No Unsourced Claims Policy** | All statistics, patient case studies, and outcome charts must carry verified clinical trial citations or verified patient consent. | Content claims database table with `isApproved = true` and `sourceCitation` fields. Unapproved claims cannot render. | **Enforced in Schema** |
| **GST Taxation & Billing Engine** | Valid GSTIN registered in India for both healthcare services (SAC 9993) and nutritional goods (HSN 2106). | State-based CGST/SGST/IGST tax calculation engine integrated into order checkout and invoice PDF generation. | **Engine Ready** |
