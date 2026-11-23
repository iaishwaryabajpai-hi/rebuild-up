# Product Requirements Document (PRD): Rebuild Up Clinical Landing Page

## 1. Product Overview
The Rebuild Up landing page is the primary patient acquisition portal. It functions as a clinical intake gateway, an educational platform for metabolic science, and a secure e-commerce hub for high-touch clinical weight care protocols.

## 2. Target Audience
- Patients seeking sustainable, physician-led weight loss using GLP-1/GIP therapy.
- Patients concerned about muscle preservation (sarcopenia) during rapid weight loss.
- High-intent users looking for "at-home" medical care that mimics a premium clinic experience.

## 3. Core Functional Requirements

### 3.1. Clinical Narrative (The "Metabolic Precision" Hero)
- **Visuals**: High-resolution, editorial-grade photography showcasing the ecosystem (GLP-1 pen, precision nutrition, clinical support).
- **Messaging**: Shift focus from "fat loss" to "lean mass defense."
- **Key Elements**: 
  - Dynamic visual benchmark switcher.
  - Primary call-to-action (CTA) for clinical protocol initiation.

### 3.2. Clinical Pillar Deck
- Four distinct sections defining the program's value:
  1. **Clinical Guidance**: Physician-supervised titration.
  2. **Tailored Nutrition**: Sarcopenia-defense formulations.
  3. **Metabolic Health**: Data-driven, biomarker tracking.
  4. **Long-Term Longevity**: Behavioral conditioning to prevent rebound.

### 3.3. Direct-to-Consumer Clinical Ordering
- **Checkout Drawer**: A focused, non-distracting UI component to capture:
  - Protocol tier selection (e.g., 1-month vs. 3-month).
  - Patient Pincode (for Care Team/Nurse home visit routing).
  - Nutritional flavor preferences.
- **Payment Logic**: Secure payment gateway authorization with a "100% Refund Guarantee" if the doctor deems the protocol unsafe after intake.

### 3.4. Care Team Roster
- Direct humanization of the medical staff. Real names, credentials, and specialties (Endocrinologist/MD, Registered Nurse). This is critical for trust and the "Zero-Bot" brand promise.

---

## 4. Technical Specifications

### 4.1. Design Tokens
- **Palette**:
  - `Base`: `#0A0A0A` (Charcoal)
  - `Primary`: `#063A26` (Forest Emerald)
  - `Accent`: `#00FF88` (Active Mint)
  - `Typography`: `#FFFFFF` (Primary), `#888888` (Secondary)
- **Typography**: Geometric Sans (e.g., *Inter*) for high-density information, Monospace (e.g., *JetBrains Mono*) for clinical data labels.

### 4.2. Functional Components
- `CheckoutDrawer`: Client-side state manager for selection, validation, and order submission.
- `ClinicalIntakeModal`: A secondary portal that opens upon order success to capture detailed medical history.
- `CareTeamMatcher`: Logic mapping pincode strings to an array of nearest clinicians (SQL lookup or client-side mock).

---

## 5. Success Metrics
- **Conversion Rate**: Percentage of landing page visitors initiating a clinical order.
- **Consultation Fill Rate**: Percentage of orders converted to completed physician video consults.
- **Onboarding Speed**: Average time taken from landing page load to clinical intake completion.

---

## 6. Roadmap
- **MVP**: Landing page live, checkout drawer functional, order data persisted to backend.
- **Phase 2**: Real-time integration with Clinician EHR for immediate doctor notification on new orders.
- **Phase 3**: Automated cold-chain logistics trigger upon doctor consult approval.
