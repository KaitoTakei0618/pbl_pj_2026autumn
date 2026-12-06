
export const MAX_FILE_SIZE =
  20 * 1000 * 1000;

export const ACCEPTED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
  "application/pdf",
];

export const ACCEPTED_FILE_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "heic",
  "heif",
  "pdf",
];

export function validateRecordFile(
  file: File
): string | null {
  const extension = file.name
    .split(".")
    .pop()
    ?.toLowerCase();

  if (
    !extension ||
    !ACCEPTED_FILE_EXTENSIONS.includes(extension)
  ) {
    return "JPEG・PNG・WebP・HEIC・HEIF・PDF形式のファイルを選択してください。";
  }

  if (
    file.type &&
    file.type !== "application/octet-stream" &&
    !ACCEPTED_FILE_TYPES.includes(file.type)
  ) {
    return "対応していないファイル形式です。";
  }

  if (file.size === 0) {
    return "空のファイルはアップロードできません。";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "ファイルサイズは20MB以下にしてください。";
  }

  return null;
}

// HEIC・HEIF形式かどうかを判定
export function isHeifFile(
  file: File
): boolean {
  return /\.(heic|heif)$/i.test(file.name);
}

// ファイル名から拡張子を取り除く
export function getDefaultTitle(
  filename: string
): string {
  return filename
    .replace(/\.[^.]+$/, "")
    .trim()
    .slice(0, 100);
}

// ファイルサイズを読みやすい形式に変換
export function formatFileSize(
  bytes: number
): string {
  if (bytes < 1000) {
    return `${bytes} B`;
  }

  if (bytes < 1000 * 1000) {
    return `${(bytes / 1000).toFixed(1)} KB`;
  }

  return `${(
    bytes / (1000 * 1000)
  ).toFixed(1)} MB`;
}
