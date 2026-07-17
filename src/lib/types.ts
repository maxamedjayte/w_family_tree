export type UserRole = "super_admin" | "admin" | "finance" | "member";
export type PersonType = "ROOT" | "PERSON";
export type Gender = "male" | "female";
export type EmploymentStatus = "working" | "not_working" | "student";
export type MaritalStatus = "single" | "married" | "divorced" | "widowed";

export const EMPLOYMENT_LABELS: Record<EmploymentStatus, string> = {
  working: "Working",
  not_working: "Not Working",
  student: "Student",
};

export const MARITAL_LABELS: Record<MaritalStatus, string> = {
  single: "Single",
  married: "Married",
  divorced: "Divorced",
  widowed: "Widowed",
};

export const EDUCATION_LEVELS = [
  "Primary School",
  "Secondary School",
  "Diploma",
  "Bachelor Degree",
  "Master Degree",
  "PhD",
] as const;

export interface Country {
  id: string;
  name: string;
  code: string | null;
  created_at: string;
}

export interface Region {
  id: string;
  country_id: string;
  name: string;
  created_at: string;
}

export interface City {
  id: string;
  region_id: string;
  country_id: string | null;
  name: string;
  created_at: string;
}

export interface WorkExperience {
  id: string;
  person_id: string;
  company: string | null;
  position: string | null;
  work_place: string | null;
  country: string | null;
  city: string | null;
  from_date: string | null;
  to_date: string | null;
  present: boolean;
  created_at: string;
}

export interface Education {
  id: string;
  person_id: string;
  level: string | null;
  education_place: string | null;
  country: string | null;
  city: string | null;
  from_date: string | null;
  to_date: string | null;
  present: boolean;
  created_at: string;
}

export interface AppUser {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Person {
  id: string;
  person_type: PersonType;
  parent_id: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string | null;
  full_name: string | null;
  nickname: string | null;
  title: string | null;
  biography: string | null;
  gender: Gender | null;
  employment_status: EmploymentStatus | null;
  marital_status: MaritalStatus | null;
  birth_date: string | null;
  death_date: string | null;
  country: string | null;
  city: string | null;
  country_id: string | null;
  region_id: string | null;
  city_id: string | null;
  address: string | null;
  phone_number: string | null;
  profile_photo: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  finance: "Finance",
  member: "Member",
};
