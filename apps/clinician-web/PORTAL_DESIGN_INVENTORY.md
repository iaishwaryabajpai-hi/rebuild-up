# Doctor portal design inventory

The archive contains 14 screen compositions. The two intake queue screens represent variations of the same workflow. Control names below describe the supplied designs. Sample doses, names, counts and timestamps are illustrative.

The shared layout uses a left navigation rail, a top action bar, a patient identity header on chart pages, section tabs, and contextual review panels or drawers.

## Patients clinical directory

**Sections**

- Patients Directory
- Onboard New Patient

**Table columns**

- Patient & Identifier
- Primary Condition / ICD
- Status
- Priority
- Last Visit
- Next Scheduled
- Adherence
- Active Program
- Msg
- Actions

**Form fields**

- Legal First Name *
- Legal Last Name *
- Date of Birth
- Assigned Sex
- EHR MRN Auto
- Primary Mobile Phone
- Patient Email (Portal Access)
- Primary Diagnosis / Indication *
- Baseline Weight (lbs)
- Height (in)
- Calculated BMI
- Recent HbA1c (%)
- Known Drug Allergies
- Enrolled Clinical Program *
- Weight Health GLP-1 Intensive Includes automated titration alerts and digital scale sync High Engagement
- Cardio-Metabolic Intensive Direct blood pressure cuff sync & lipid management
- Standard Cardiometabolic Clinic Routine quarterly evaluations
- Primary Attending Physician

**Actions and views**

- Compact
- Default
- + New Patient
- All Patients 142
- GLP-1 Reviews Due 14
- Critical / High Risk 8
- Overdue Follow-up 12
- Program Buyers 45
- Recent Discharges 6
- Message Selected
- Schedule Batch Follow-up
- Export Cohort CSV
- Previous
- Next
- Previous Step
- Cancel
- Continue to Step 2

## Patient workspace visit mode

**Sections**

- Medication Tolerance & Adverse Reaction Review
- Vitals & Device Measurements
- Clinical Assessment & Plan (SOAP)
- Orders & Clinical Actions Pending Sign-off
- Confirm Clinical Sign-off

**Form fields**

- No Adverse Effects Smooth tolerance at current 0.5mg
- Mild Nausea (Grade 1) Transient, self-resolving symptoms
- Significant Intolerance Vomiting, severe constipation, abdominal pain

**Actions and views**

- Consult Link
- Emergency Care
- + Tolerating 0.5mg
- + Mild GI Resolved
- + Escalate to 1.0mg
- + 2L Hydration Req
- Force Peripheral Refresh
- Insert GLP-1 Titration Template
- B
- I
- U
- Add Action Item
- Save Draft & Exit
- Sign & Complete Visit
- Cancel & Continue Editing
- Execute Sign-off

## Programs intake queue orders

**Sections**

- Programs & Intake Management

**Table columns**

- Order Ref
- Patient Name & Age
- Purchased Program
- Submitted
- Medical Red Flags
- Assigned Doctor
- Status
- Actions

**Actions and views**

- Queue View (Care Requests) 24
- Orders View (Purchased Plans)
- Triage Filter
- Manual Intake Route
- All 24
- New 8
- Intake Review 4
- Doctor Assigned 5
- Scheduled 4
- Consulted 3
- Confirm & Send Video Link
- Send
- Accept & Schedule
- Order Lab Re-test
- Decline / Reroute

## Patient profile clinical hub timeline

**Sections**

- Eleanor Vance
- Since Last Visit (Oct 24, 2024 → Today, Nov 12)
- Unified Timeline
- Prescribe / Change Dose

**Table columns**

- Clinical Metric
- Previous (Oct 24)
- Current (Nov 12)
- Delta / Velocity
- Source Device
- Status

**Form fields**

- Active Drug Entity
- Titration Protocol Selection
- 0.5 mg Current Weekly SubQ Maintained 4 wks
- 1.0 mg Weekly SubQ Recommended Next
- 2.0 mg Weekly SubQ Requires 4 wks @ 1.0
- Patient Instructions & Clinical Notes
- Dispense Quantity
- Refills Authorized

**Actions and views**

- Prescribe / Change Dose
- Message
- Schedule
- Start Visit (Guided)
- Overview
- Care Plan
- Medications 3
- Vitals, Labs & Reports
- Home Visits & Injections
- Messages
- Change Dose
- All
- Visits
- Medications
- Vitals
- Alerts
- View Full Encounter Archive (14 events)
- Change
- Discard Changes
- Review & Electronically Sign

## Today clinical worklist triage

**Sections**

- Today — Clinical Worklist & Triage
- Needs You Now
- Today's Schedule & Consultations
- Waiting for Reply (>2h SLA)
- Patients to Watch

**Actions and views**

- Force EHR Re-sync
- Quick Triage All (4)
- Dismiss
- Review & Open Chart
- Inspect Sensors
- Approve Dispatch
- Edit SOAP
- Sign & Complete
- Rx Ondansetron
- Adjust Dose
- View Full Day Calendar
- Pre-Chart
- Start Visit
- Review History
- View Quest PDF
- Call Patient
- Questionnaire
- Join Call
- Apply Backup Sensor Now
- Order Clinic Replacement
- Custom Reply
- Trigger CoverMyMeds PA Appeal
- Routing to Care Navigator
- Results Verified & Added to Chart

## Patient profile medications safety drawer

**Sections**

- Eleanor Vance
- Medication Management & Regimen
- Medication Audit Trail & Titration Log
- Prescribe / Change Medication Dose
- Automated Safety & Interaction Engine

**Form fields**

- Medication & Formulation Pre-selected for titration
- Dose Escalation Step Current: 0.5 mg Weekly
- Route
- Frequency
- Supply Duration
- Dispense Qty
- Refills Auth
- Fulfillment Pharmacy Change Pharmacy
- Send plain-language care update to patient in My Care
- Mandatory Clinical Indication / Rationale * Required

**Actions and views**

- Prescribe / Change Dose
- Start Visit
- GLP-1 Dose Review Shortcut Fasting 104 mg/dL • Δ -3.8kg
- Export Reconciled PDF
- Prescribe New Drug
- Active Regimen 3
- Audit History & Titrations 7
- Interactions & Safety Monitoring 0 severe
- Titrate / Change Dose
- Adjust
- 0.5 mg Current Dose
- 1.0 mg Target Step (Selected)
- 2.0 mg Max Ceiling
- Change Pharmacy
- Cancel
- Verify & Sign Prescription

## Patient profile vitals labs reports

**Table columns**

- Biomarker & Code
- Observed Value
- Reference Range
- Velocity (3-mo trend)
- Interpretation Flag
- Collection & Source
- Actions

**Form fields**

- Publish verified biomarkers to Eleanor Vance's longitudinal record and update clinical charts

**Actions and views**

- Start Visit (Guided)
- Prescribe / Dose
- Message
- Schedule
- Vitals Telemetry
- Labs & Diagnostic Reports
- Uploaded Documents & Raw PDFs 3
- + Upload Lab Report (PDF/Image)
- Order New Labs (Quest / LabCorp)
- Export Report (PDF)
- All Biomarkers (18)
- Metabolic Panel (BMP)
- Comprehensive Lipid Panel
- Renal & Liver Function
- Glycemic Control
- Load Historical Run (24-Oct-2024)
- Accept Range
- Reject / Re-scan
- Confirm & Append (5 Biomarkers)

## Patient profile care plan goals diet tasks movement

**Sections**

- Eleanor Vance
- Target Goals & Metabolic Milestones
- Dietary Protocol & Restrictions
- Meal Review Queue
- Grilled Salmon, Steamed Quinoa & Broccoli
- Greek Yogurt with Chia Seeds & Blueberries
- Daily Prescribed Tasks & Adherence Breakdown
- Movement & Physical Rehabilitation Protocol
- Add Care Plan Task

**Table columns**

- Protocol Task Name
- Device / Sync Mode
- Frequency & Window
- Linked Clinical Goal
- 7-Day Adherence Streak
- Actions

**Form fields**

- Task Title / Action Item
- Target Category
- Frequency
- Time Window
- Sync / Verification Method
- Associated Clinical Goal
- Clinician Clinical Instructions

**Actions and views**

- Start Visit (Guided)
- Prescribe / Dose
- Consolidated View
- Target Goals
- Diet & Nutrition
- Daily Tasks
- Movement Protocol
- + Add Daily Task
- Prescribe Movement
- Apply Plan Template
- Edit Protocol
- Reply
- View All Photo Logs
- Add Task
- Update Exercise Rx
- Cancel
- Save & Push to Patient

## Patient profile home visits injections

**Sections**

- Home Visits & Injections
- Recent & Scheduled Visits

**Actions and views**

- Start Visit (Guided)
- Prescribe / Dose
- Message
- Schedule
- Dispatch Nurse
- Pending Dispatch 1
- Scheduled 2
- Completed 4
- Request Change
- Approve Dispatch

## Alerts clinical triage escalation hub

**Form fields**

- Send Patient Protocol
- Adjust Glargine Dose
- Schedule Telehealth (Today)
- Dispatch On-Call Nurse
- Direct Clinical Dispatch to Patient Mobile App

**Actions and views**

- All 14
- Open 8
- Critical 4
- Acknowledged 2
- Snoozed 1
- Sort: Severity
- Triage
- Chart
- Acknowledge
- Reroute
- Adjust Dose
- Call RN
- Discontinue
- Dispatch Sensor
- Reset Preset
- 1h (Awaiting reply)
- 4h
- Resolve & Update Plan

## Inbox unified messaging

**Sections**

- Eleanor Vance

**Actions and views**

- All (12)
- Unread (3)
- Urgent (2)
- EV Eleanor Vance 62F • #88210 14m ago My Dexcom just alerted 248 mg/dL... Doctor Critical
- MS Marcus Sterling 1 48M • #74199 38m ago Courier ETA confirmed for 45 mins Care Team Unread
- JB Julian Bennett 2 45M • #88210 1h ago Still having mild nausea after 1.0mg... Doctor Unread
- AV Arthur Vance 74M • #90123 2h ago RN Sarah: Holding Metformin pending MD review Internal
- CG Clara Gomez 58F • #55410 3h ago Sensor replacement shipped via FedEx Care Team
- Audio Call
- Doctor (Patient & MD)
- Care Team (Patient, RN, Coach)
- Internal (Staff Only - Not visible to patient)
- Check ketones & drink 16oz water
- Schedule 15m telehealth today
- Confirm bedtime Glargine dose
- Attach Lab/File
- Insert Template
- Convert to Task
- Assign to RN
- Mark Resolved
- Send
- Start Visit
- Prescribe / Dose
- Schedule

## Page 8 programs intake queue orders

**Table columns**

- Order Ref
- Patient Details
- Purchased Program
- Submitted
- Medical Red Flags
- Assigned Doctor
- Status
- Actions

**Actions and views**

- Queue View (Care Requests) 24
- Orders View (Purchased Plans)
- Triage Filter
- Manual Route
- All (24)
- New (8)
- Intake Review (4)
- Doctor Assigned (5)
- Scheduled (4)
- Consulted (3)
- Active View
- Review File
- View Slot
- Claim Case
- Timeline Audit
- Open Unified Workspace
- Confirm & Send Video Link
- Send
- Accept & Schedule
- Order Lab Re-test
- Decline / Reroute

## Programs orders view purchased plans

**Sections**

- Claire Dupont, 52F
- Issue Refund & Cancel Plan

**Table columns**

- Order / Date
- Patient / Buyer
- Plan & Tier
- Billing
- Fulfillment
- Consult
- Assigned MD
- Action

**Form fields**

- Assigned Doctor (Coordinator Authority):
- Refund Amount
- Mandatory Refund Reason
- Clinical / Operational Notes

**Actions and views**

- Queue View (Care Requests) 24
- Orders View (Purchased Plans) 38
- Export CSV
- Configure Columns
- All Orders 38
- Unassigned MD 3
- Awaiting Consult 7
- Active in Program 22
- Refund Requested 2
- Completed 4
- Active
- Review
- Assign MD
- Triage
- Remind
- Action
- Reassign
- Reschedule Video Consult
- Resend Invite
- Issue Refund / Cancel Subscription...
- Cancel
- Confirm Refund & Terminate Order

## Consultation room active telehealth visit

**Form fields**

- Immediate Glargine correction: 4 units SubQ Stat Administer now with 16 fl oz oral water hydration.
- Schedule Virtual CGM Nurse Check in 48 Hours RN Sarah Jenkins assigned for follow-up review on Thursday.
- Deliver Urine Ketone Test Strips via Priority Courier AuraHealth Pharmacy drop-off within 2 hours.
- Approve Semaglutide Dose Escalation to 1.0 mg/wk Effective following next Sunday review, contingent on stable glycemia.

**Actions and views**

- + Invite RN Sarah
- End Call
- Reset to Draft
- Save Draft
- Complete & Sign Visit #189201994
