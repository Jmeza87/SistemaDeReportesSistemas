export type CaseStatus = "Solicitud" | "En Ejecución" | "Culminada";

export interface Profile {
  id: string;
  full_name: string;
  role: "admin" | "member";
}

export interface Company {
  id: string;
  name: string;
}

export interface Department {
  id: string;
  name: string;
  company_id: string;
}

export interface Subtask {
  id: string;
  case_id: string;
  description: string;
  completed: boolean;
}

export interface Case {
  id: string;
  company_id: string;
  department_id: string;
  requester_name: string;
  description: string;
  assigned_to: string;
  status: CaseStatus;
  created_at: string;
  updated_at: string;
  companies?: { name: string };
  departments?: { name: string };
  profiles?: { full_name: string };
  subtasks?: Subtask[];
}
