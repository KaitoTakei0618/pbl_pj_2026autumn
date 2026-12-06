
export interface User {
  public_id: string;
  display_name: string;
  email: string;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface RecordData {
  id: number;
  title: string;
  file_type: "image" | "pdf";
  original_filename: string;
  page_count: number;
  created_at: string;
  updated_at: string;
}

export interface DbCheckResponse {
  status: string;
  result: number;
}

export interface UserCreate {
  display_name: string;
  email: string;
  password: string;
}
