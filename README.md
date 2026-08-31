# CarePulse

```
carepulse/
│
├── frontend/                 # Next.js
│   ├── .env.local
│   ├── app/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── dashboard/page.tsx
│   ├── components/
│   │   ├── auth/                  # LoginForm, RegisterForm (details -> OTP -> password), LogoutButton
│   │   ├── dashboard/             # OwnerDashboard/DoctorDashboard/PatientDashboard (built, not rendered yet)
│   │   └── ui/
│   └── package.json
│
├── backend/                  # Node.js + Express, modular monolith
│   ├── .env
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── authController.ts
│   │   │   │   ├── authRoutes.ts
│   │   │   │   ├── PendingRegistration.ts  # OTP
│   │   │   │   └── emailService.ts
│   │   │   └── users/
│   │   │       ├── userController.ts       # patients/doctors RBAC endpoints
│   │   │       ├── userRoutes.ts
│   │   │       └── User.ts                 # role: owner | doctor | patient
│   │   ├── shared/
│   │   │   ├── middleware/auth.ts    # requireAuth, requireRole
│   │   │   ├── utils/otp.ts
│   │   │   └── types/express.ts      # AuthedRequest
│   │   ├── config/db.ts
│   │   ├── scripts/seedUser.ts
│   │   └── server.ts
│   └── package.json
│
└── README.md
```

## Stack

- **Frontend**: Next.js (App Router) + TypeScript
- **Backend**: Node.js + Express + TypeScript
- **Database**: MongoDB (via Mongoose)
- **Auth**: JWT (`{ id, role }`) in an httpOnly cookie. `proxy.ts` in the frontend gates `/dashboard` by checking with the backend before rendering.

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

`frontend/.env.local` needs `BACKEND_URL` (server-side, used for the dashboard auth check and `proxy.ts`) and `NEXT_PUBLIC_API_URL` (client-side, used by the registration form).

Seed an owner, a doctor, and a patient (the patient pre-assigned to the doctor):

```
cd backend && npm run seed
```

## Run

```
cd backend && npm run dev    # http://localhost:5000
cd frontend && npm run dev   # http://localhost:3000
```

Visit `http://localhost:3000` — it redirects to `/login`. Register at `/register` or log in with a seeded account to reach `/dashboard`.

## Registration flow

1. `POST /api/auth/register/start` `{ name, email }` → 6-digit OTP, bcrypt-hashed into a `PendingRegistration` doc, emailed via Brevo. 60s resend cooldown; abandoned pending registrations auto-expire after 24h.
2. `POST /api/auth/register/resend-otp` `{ email }` — same cooldown, plus 5 resends/hour.
3. `POST /api/auth/register/verify-otp` `{ email, otp }` — 10 min expiry, max 5 wrong attempts before lockout.
4. `POST /api/auth/register/complete` `{ email, password, confirmPassword }` — creates the `User` with `role: "patient"` (bcrypt-hashed password), deletes the pending doc.

## Roles

`User.role` is `owner` / `doctor` / `patient` (defaults to `patient`), plus `specialization` (doctor) and `assignedDoctor` (patient). RBAC is enforced via `requireRole(...roles)` in `shared/middleware/auth.ts`:

- `GET /api/users/patients` — owner sees all patients; doctor sees only their assigned patients.
- `GET /api/users/doctors` — owner only.
- `PATCH /api/users/patients/:id/assign-doctor` — owner only.

The `OwnerDashboard` / `DoctorDashboard` / `PatientDashboard` components exist in `components/dashboard/` and call these endpoints, but `/dashboard` currently renders only a minimal "Welcome, [name]" placeholder — they're built but not wired in yet.

## Note

An earlier version of this project replaced the flat `role` field with a full multi-organization Role/Permission/AccessRequest system (hospitals, mutable roles, approval workflows). That was reverted at the user's request back to this simpler flat-role model — the organization/permission work is not present in the current codebase.
