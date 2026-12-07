export type EmailStatus =
  | "unverified"
  | "pattern_only"
  | "mx_valid"
  | "verified"
  | "risky"
  | "unknown";

export type OutreachStatus =
  | "draft"
  | "sent"
  | "replied"
  | "no_reply"
  | "meeting";

export interface Startup {
  id: string;
  name: string;
  domain: string;
  sector: string;
  stage: string;
  city: string;
  description: string;
  short_summary?: string | null;
  website: string;
  why_work_here: string;
  source_url: string;
}

export interface Founder {
  id: string;
  startup_id: string;
  name: string;
  role: string;
  education: string;
  past_companies: string[];
  interests: string[];
  public_profile_url: string;
  email_guess: string;
  email_status: EmailStatus;
  source_url: string;
  public_fact?: string | null;
  public_fact_source_url?: string | null;
}

export interface StartupWithFounders extends Startup {
  founders: Founder[];
}

export interface UserProfile {
  id?: string;
  user_id?: string;
  session_id?: string;
  name: string;
  education: string[];
  companies: string[];
  skills: string[];
  interests: string[];
  city: string;
  plan?: "free" | "pro";
  graduation_year?: string | null;
  looking_for?: string | null;
  project_url?: string | null;
}

export interface OutreachRecord {
  id: string;
  user_id?: string;
  session_id?: string;
  founder_id: string;
  subject: string;
  body: string;
  status: OutreachStatus;
  created_at: string;
  updated_at: string;
}
