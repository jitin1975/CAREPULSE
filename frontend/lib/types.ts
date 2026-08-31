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
}

export interface OrgRole {
  _id: string;
  name: string;
  status: "active" | "disabled";
}
