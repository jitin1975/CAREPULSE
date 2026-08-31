export interface CurrentUser {
  _id: string;
  name: string;
  email: string;
  accountType: "patient" | "doctor";
  isPlatformOwner: boolean;
  accountStatus: "active" | "disabled";
  dateOfBirth?: string;
}

export interface Organization {
  _id: string;
  name: string;
  type: "hospital" | "pharmacy" | "independent" | "other";
  status: "active" | "disabled";
  contactEmail?: string;
  createdAt?: string;
}

export interface OrgRole {
  _id: string;
  name: string;
  status: "active" | "disabled";
  permissions?: Record<string, boolean>;
}

export interface OrgMember {
  _id: string;
  userId: { _id: string; name: string; email: string; accountType?: "patient" | "doctor" } | string;
  roleId: { _id: string; name: string } | string | null;
  status: "pending" | "active" | "rejected" | "revoked";
  approvedAt?: string;
}

export interface PlatformOverview {
  totalOrganizations: number;
  activeHospitals: number;
  independentDoctors: number;
  totalPatients: number;
  activeUsers: number;
}

export interface MyAdministeredOrganization {
  membershipId: string;
  organization: Organization;
  role: OrgRole | null;
}

export interface HospitalOverview {
  totalPatients: number;
  totalDoctors: number;
  totalStaff: number;
  activeUsers: number;
}

export interface AccessRequestItem {
  _id: string;
  requesterId: { _id: string; name: string; email: string } | string;
  requestType: "org_membership" | "independent_doctor" | "patient_share" | "doctor_patient_access";
  organizationId?: string;
  requestedRoleId: { _id: string; name: string } | string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface PlatformUser {
  _id: string;
  name: string;
  email: string;
  accountType: "patient" | "doctor";
  isPlatformOwner: boolean;
  accountStatus: "active" | "disabled";
  createdAt: string;
}

export type VitalType =
  | "spo2"
  | "heart_rate"
  | "respiratory_rate"
  | "blood_pressure"
  | "body_temperature"
  | "blood_glucose";

export interface Vital {
  _id: string;
  patientId: string;
  type: VitalType;
  value: number;
  secondaryValue?: number;
  unit: string;
  source: "manual" | "simulated" | "device";
  recordedAt: string;
  recordedBy: string;
}

export interface PatientConsent {
  _id: string;
  recipientType: "user" | "organization";
  recipientId: { _id: string; name: string; email: string } | string;
  status: "active" | "revoked";
  grantedAt: string;
  revokedAt?: string;
}
