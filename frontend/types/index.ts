// =========================
// User
// =========================

export interface User {
  public_id: string;
  display_name: string;
  email: string;
  created_at: string;
  avatar_path: string | null;
}

export interface UserCreate {
  display_name: string;
  email: string;
  password: string;
}

export interface UserPublicData {
  public_id: string;
  display_name: string;
}

export interface UserUpdate {
  display_name: string;
}

export interface PasswordUpdate {
  current_password: string;
  new_password: string;
}


// =========================
// Authentication
// =========================

export interface Token {
  access_token: string;
  token_type: string;
}


// =========================
// Database
// =========================

export interface DbCheckResponse {
  status: string;
  result: number;
}


// =========================
// Record
// =========================

export interface RecordData {
  id: number;
  title: string;
  file_type: "image" | "pdf";
  original_filename: string;
  page_count: number;
  created_at: string;
  updated_at: string;
}

export interface RecordDetailData extends RecordData {
  is_owner: boolean;
}


// =========================
// Memo
// =========================

export interface MemoData {
  id: number;
  record_id: number;
  page_number: number;
  slot: number;

  x_norm: number;
  y_norm: number;

  title: string;
  content: string;

  created_at: string;
  updated_at: string;
}

export interface MemoCreate {
  page_number: number;

  x_norm: number;
  y_norm: number;

  title: string;
  content: string;
}

export interface MemoUpdate {
  title?: string;
  content?: string;
}


// =========================
// Marker
// =========================

export interface MarkerPosition {
  x_norm: number;
  y_norm: number;
}

export interface ViewerMarkerProps {
  memos: MemoData[];

  showMarkers: boolean;
  placingMarker: boolean;

  selectedMemoId: number | null;
  pendingPosition: MarkerPosition | null;

  onMarkerClick: (memo: MemoData) => void;

  onPositionSelect: (
    position: MarkerPosition
  ) => void;

  onToggleMarkers: () => void;
}


// =========================
// Attachment
// =========================

export interface AttachmentData {
  id: number;
  memo_id: number;

  file_name: string;
  mime_type: string;

  created_at: string;
}


// =========================
// Record Share
// =========================

export interface RecordShareCreate {
  public_id: string;
}

export interface RecordShareData {
  id: number;
  record_id: number;

  user: UserPublicData;

  permission: "view" | "edit";

  created_at: string;
}

export interface SentRecordData extends RecordData {
  shares: RecordShareData[];
}

export interface ReceivedRecordData extends RecordData {
  owner: UserPublicData;

  permission: "view" | "edit";

  shared_at: string;
}