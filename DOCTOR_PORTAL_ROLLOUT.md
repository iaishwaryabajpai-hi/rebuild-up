# Rebuild Up doctor portal rollout

## Programs changes in this iteration

- The Programs sidebar entry opens the consultation queue inside the clinical workspace. Program orders has its own tab with search, status filtering, and a selected-order summary.
- The queue keeps intake, preparation progress, assignment, appointment scheduling and rescheduling, phone and video joining, document review, refund requests and processing, and consultation messages. Actions follow the permissions granted by the existing API.
- Orders associated with a submitted care request can appear for the assigned doctor before an appointment has been created. Eligible orders open the accessible request directly. Historical orders with an appointment can still appear for their assigned doctor. Orders without an accessible request show their own information and appointment status.

## Portal audit

| Area | Current capability | Add here |
| --- | --- | --- |
| Home | Calendar snapshot, critical alerts, and basic counts | Worklist for requested callbacks, consults ready to join, dispatch approvals, unread threads, and drafts. Every row should open its specific item. |
| Patients | Searchable roster, patient overview, recorded vitals, and links to chart sections | Server-side pagination and filters, next and last visit dates, duplicate-safe onboarding, allergies and care-team strip, and saved views after core workflow is stable. |
| Patient chart | Overview, vitals, medication and plan reads, and basic home-visit list | Provenance and units on more readings, verified laboratory reports, document upload and sharing, nutrition and movement tools, and dispatch checks with dual sign-off. |
| Visit | Six-step browser-session draft with a review screen | Server-side drafts, explicit signature, atomic write of visit record and follow-up work, patient summary delivery, and audit history. |
| Inbox | Search and categories for clinical items, patient channels and message composer | Server-backed thread previews and unread counts, direct item links, eligible attachments, and a decision about mapping pre-enrollment and post-enrollment conversations. |
| Alerts | Open and severity filters, chart links and acknowledgment | Alert detail, resolution with reason, assignment and escalation, and organization-specific response expectations. |
| Programs | Queue, order details, and links to existing actions | Explicit order-to-request record, appointment synchronization across workflows, order timeline and payment reconciliation, controlled fulfillment, and outcome tracking. |
| Library | Visit template list | Preview, apply to a patient draft, controlled duplication and publication, then reusable order sets and handouts. |
| Profile and access | Account display, sign-out, and link to profile editor | Map each role to its permitted workflows, verify organization isolation and access logs, add session timeout behavior, and implement delegated cover and reauthentication where required. |

## Delivery sequence

### 1. Complete the paid consultation workflow

Make Programs the entry point for a paid request. Add a durable order-to-request reference and reconcile older records against trusted payment and patient identifiers. Show payment, request, appointment and fulfillment statuses separately. Add explicit scheduling outcomes, rescheduling history, and a patient-visible confirmation. Keep refunds tied to the original captured payment and display gateway reconciliation status.

Acceptance requires a test-mode purchase to appear in the correct queue and order list. An authorized staff member assigns it, the doctor reschedules it, and the patient sees the same appointment. Run a separate test-mode refund with the appropriate role and verify its history. Include denied access and duplicate submission checks.

### 2. Complete the patient visit and chart

Move drafts into the server, attach them to the relevant patient and visit, and surface them on Home. Make review and signing a single explicit transition. Define which changes are committed together and how patient notifications retry. Add medication, care plan, laboratory, document and home-care actions at the point where a clinician views the related data.

Acceptance requires that a clinician can start a visit, resume it from another browser session, review and sign once, and reopen the signed record. Verify that the patient sees the intended summary and that signing and dispensing permissions are enforced independently.

### 3. Finish daily operations

Add unread state and deep links in Inbox, alert escalation and cover, template preview and reuse, and organization-specific queues. Make search span records a user is authorized to see. Use shared form, status, error, empty, and confirmation treatments. Validate responsive use and keyboard navigation on the high-frequency workflows.

Acceptance requires role-based walkthroughs for doctor, administrator, and any enabled coordination or nursing roles, plus an audit of accessibility and record isolation.

### 4. Pilot and release

Use synthetic records and payment test mode for workflow acceptance. Pilot with a small clinical team, log failed handoffs and duplicate work, and fix the highest-impact issues before expanding. Track payment-to-assignment time, assignment-to-confirmation time, unfinished visits, failed notifications, and refund reconciliation backlog. Establish who handles integration failures and how clinicians recover an interrupted workflow.

Release requires completed workflow walkthroughs, verified ownership checks, successful integration and backup recovery drills, and named owners for operational support.
