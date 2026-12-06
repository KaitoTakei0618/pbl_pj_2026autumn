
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
// =========================
// Memo types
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


export interface MarkerPosition {
  x_norm: number;
  y_norm: number;
}
// =========================
// Viewer marker types
// =========================

export interface ViewerMarkerProps {
  memos: MemoData[];

  showMarkers: boolean;

  placingMarker: boolean;

  selectedMemoId: number | null;

  pendingPosition: MarkerPosition | null;

  onMarkerClick: (
    memo: MemoData
  ) => void;

  onPositionSelect: (
    position: MarkerPosition
  ) => void;

  onToggleMarkers: () => void;
}

// =========================
// Attachment types
// =========================

export interface AttachmentData {
  id: number;
  memo_id: number;

  file_name: string;
  mime_type: string;

  created_at: string;
}