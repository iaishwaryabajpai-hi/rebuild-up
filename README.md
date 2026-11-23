# Rebuild Up

Rebuild Up is a full-stack digital health platform designed for physician-guided, evidence-based health transformation and metabolic management.

---

## Architecture Overview

This monorepo contains the complete platform architecture:

```
rebuild-up/
├── apps/
│   ├── web/               # Next.js 14 web application & marketing landing page (Firebase Hosting)
│   ├── patient-mobile/    # React Native / Expo iOS & Android patient app
│   ├── clinician-web/     # Clinician portal and dashboard
│   ├── api/               # NestJS microservices backend with Prisma ORM & PostgreSQL
│   ├── food-worker/       # Cloudflare Worker for AI nutrition recognition & food delivery sync
│   └── worker/            # Background worker for reminders and alert escalations
├── packages/
│   ├── types/             # Shared TypeScript types and interfaces
│   ├── validation/        # Shared Zod validation schemas
│   ├── auth/              # Shared authentication utilities
│   ├── design-tokens/     # Design system tokens and styling
│   ├── clinical-rules/    # Clinical rules engine and alert evaluation
│   └── food-providers/    # Integrations for Swiggy, Zomato, and nutrition databases
└── docs/                  # Architecture documentation and PRDs
```

---

## Key Features

- **Physician-Supervised Protocols**: Continuous care tracking and medical-grade metrics.
- **AI Food Recognition & Logging**: Instant macro and micronutrient analysis via Claude & Gemini multimodal vision models.
- **Real-Time Patient App**: Medication adherence, vitals logging, habit coaching, and doctor messaging.
- **Enterprise Web & Landing Experience**: High-performance cinematic landing page with interactive plan selection, Razorpay billing integration, and secure phone/OTP authentication.
- **Clinical Rules Engine**: Automated alerting and escalation for abnormal patient biomarkers and vitals.

---

## Tech Stack

- **Frontend Web**: Next.js 14, React 18, Tailwind CSS, Framer Motion
- **Mobile**: React Native, Expo SDK 51, TypeScript
- **Backend API**: NestJS, Prisma ORM, PostgreSQL
- **Edge Functions**: Cloudflare Workers (Wrangler)
- **Deployment**: Firebase Hosting (Web), Docker (API & Workers)

---

## Quickstart

### Prerequisites
- Node.js (v18+)
- pnpm or npm
- PostgreSQL (for local NestJS API)

### Installation
```bash
# Clone the repository
git clone https://github.com/iaishwaryabajpai-hi/rebuild-up.git
cd rebuild-up

# Install dependencies across all workspaces
npm install
```

### Running Locally

```bash
# Start Web application
cd apps/web && npm run dev

# Start NestJS API
cd apps/api && npm run start:dev

# Start Cloudflare Food Worker
cd apps/food-worker && npm run dev

# Start Mobile App (Metro bundler)
cd apps/patient-mobile && npm run start
```

---

## License

Proprietary. All rights reserved.
