export interface CommitteeMemberRow {
  id: string;
  name: string;
  email: string;
  committee_name: string;
  position_held: string;
  affiliation?: string | null;
  department?: string | null;
  badge_number?: string | null;
  photo_b64?: string | null;
  photo_url?: string | null;
  display_order?: number;
  user_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommitteeImportRow {
  name: string;
  email: string;
  committee_name: string;
  position_held: string;
  affiliation?: string;
  department?: string;
  badge_number?: string;
  photo_b64?: string;
}
