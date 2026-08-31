export interface DoctorSummary {
  _id: string;
  name: string;
  email: string;
  specialization?: string;
}

export interface PatientSummary {
  _id: string;
  name: string;
  email: string;
  dateOfBirth?: string;
  assignedDoctor?: DoctorSummary | null;
}

export interface CurrentUser {
  _id: string;
  name: string;
  email: string;
  role: "owner" | "doctor" | "patient";
  specialization?: string;
  dateOfBirth?: string;
  assignedDoctor?: DoctorSummary | null;
}
