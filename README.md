# CarePulse

```
carepulse/
│
├── frontend/                     # Next.js
│   ├── .env.local
│   ├── app/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── dashboard/page.tsx
│   ├── components/
│   │   ├── AuthPathSelector.tsx  # Patient / Doctor & Healthcare Staff
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx      # details -> OTP -> password -> (doctor) hospital/independent access request
│   │   └── ui/
│   └── package.json
│
├── backend/                      # Node.js + Express
│   ├── .env
│   ├── src/
│   │   ├── config/db.ts
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   ├── Organization.ts
│   │   │   ├── Role.ts                     # hospital-defined, mutable permissions
│   │   │   ├── OrganizationMembership.ts   # the user <-> org <-> role join, with approval workflow
│   │   │   ├── AccessRequest.ts
│   │   │   ├── PatientConsent.ts           # model only for now, no endpoints yet
│   │   │   └── PendingRegistration.ts      # OTP
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/auth.ts    # requireAuth, requirePlatformOwner, requirePermission
│   │   └── server.ts
│   └── package.json
│
└── README.md
```

## Stack

- **Frontend**: Next.js (App Router) + TypeScript
- **Backend**: Node.js + Express + TypeScript
- **Database**: MongoDB (via Mongoose)
- **Auth**: JWT (just `{ id }`) in an httpOnly cookie. `proxy.ts` in the frontend gates `/dashboard` by checking with the backend before rendering.

## Setup

```
cd backend && npm install
cd ../frontend && npm install
```

Fill in `backend/.env`:

```
MONGODB_URI=
PORT=5000
JWT_SECRET=
FRONTEND_URL=http://localhost:3000
BREVO_API_KEY=          # from Brevo: Settings -> SMTP & API -> API Keys tab (starts with xkeysib-, not xsmtpsib-)
EMAIL_FROM_ADDRESS=     # must be a verified sender in Brevo
EMAIL_FROM_NAME=
SEED_EMAIL=
SEED_PASSWORD=
```

`frontend/.env.local` needs `BACKEND_URL` (server-side, used for the dashboard auth check and `proxy.ts`) and `NEXT_PUBLIC_API_URL` (client-side, used by the registration form's first three steps).

Seed a platform owner + demo hospital (with Management/Doctor/ECG Technician roles) + a sample patient, so the register flow's hospital/role dropdowns and the approval flow are actually usable:

```
cd backend && npm run seed
```

## Run

```
cd backend && npm run dev    # http://localhost:5000
cd frontend && npm run dev   # http://localhost:3000
```

Visit `http://localhost:3000` — it redirects to `/login`. Both `/login` and `/register` show the two entry paths (Patient / Doctor & Healthcare Staff) up front; Owner is never a signup choice (granted only via the seed script / direct DB flag).

## Registration flow

1. `POST /api/auth/register/start` `{ name, email }` → 6-digit OTP, bcrypt-hashed into a `PendingRegistration` doc, emailed via Brevo. 60s resend cooldown; abandoned pending registrations auto-expire after 24h.
2. `POST /api/auth/register/resend-otp` `{ email }` — same cooldown, plus 5 resends/hour.
3. `POST /api/auth/register/verify-otp` `{ email, otp }` — 10 min expiry, max 5 wrong attempts before lockout.
4. `POST /api/auth/register/complete` `{ email, password, confirmPassword, accountType }` — `accountType` is `"patient"` or `"doctor"`, set from the path the user picked. Creates the `User` (bcrypt-hashed password), deletes the pending doc.

Patients land on `/login` after this. Doctors are auto-logged-in (via the same-origin `/api/auth/login` rewrite, so the cookie actually works on `/dashboard` — the first three registration steps call the backend directly via `NEXT_PUBLIC_API_URL`, which is cross-origin and fine since no cookie is needed yet) and shown a "request hospital access" step before reaching the dashboard, with a "skip for now" escape hatch.

## Authorization model

`identity → organization membership → org-specific role → permissions → resource access`. Nothing is trusted from the JWT beyond the user's id — every permission check re-reads the caller's `OrganizationMembership` (must be `status: "active"` for that specific org) and its `Role.permissions` map from the DB. A role's permissions are hospital-defined key/value pairs (e.g. `manage_roles`, `approve_access_requests`, `view_ecg`), not a fixed enum — two hospitals can define completely different roles.

- `Organization`: `hospital` / `pharmacy` / `independent` / `other`. Only the platform owner (`isPlatformOwner: true`) can create one.
- `Role`: scoped to one `organizationId`; hospital management creates/edits/disables them (`manage_roles` permission) *before* anyone can request them.
- `OrganizationMembership`: the join, created/activated only once an `AccessRequest` is approved — never created directly by a user.
- `AccessRequest`: `org_membership` (doctor requests a specific, already-existing, active role at a specific hospital — the backend re-validates the role actually belongs to that org and is active, it never trusts the frontend's selection) or `independent_doctor` (routed to the platform owner instead of any hospital). `patient_share` / `doctor_patient_access` types exist on the model for the patient-consent work described below but have no endpoints yet.
- Hospital admin rights (`manage_users`, `manage_roles`, `approve_access_requests`, etc.) are just permissions on whatever role a user holds *at that organization* — confirmed to not leak across organizations (a hospital's management has zero authority at a different hospital).

**Not built yet** (models exist, no endpoints/UI): patient-initiated data-sharing requests, doctors requesting access to a specific patient, and `PatientConsent`-based scoped access. Also not built: a hospital-management admin UI — role/org creation and request approval are real, working, tested endpoints, but management currently interacts with them via API only.
