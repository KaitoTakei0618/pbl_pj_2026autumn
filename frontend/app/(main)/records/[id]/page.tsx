"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useParams } from "next/navigation";
import Link from "next/link";

import {
  ArrowLeft,
  ImageIcon,
  FileText,
  CalendarDays,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import ImageViewer from "../../../../components/viewer/ImageViewer";

import { useAuth } from "../../../../contexts/AuthContext";
import { getRecord } from "../../../../lib/records";
import { ApiError } from "../../../../lib/api";

import type { RecordData } from "../../../../types";


// PDFビューアのコンポーネント型
type PdfViewerComponent =
  typeof import(
    "../../../../components/viewer/PdfViewer"
  ).default;


// 日付の整形
function formatDate(value: string): string {
  const normalizedValue =
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value}Z`;

  const date = new Date(normalizedValue);

  if (Number.isNaN(date.getTime())) {
    return "日付不明";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}


export default function RecordDetailPage() {

  const params = useParams<{ id: string }>();

  const { token, logout } = useAuth();

  const recordId = Number(params.id);

  const [record, setRecord] =
    useState<RecordData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);

  const [currentPage, setCurrentPage] =
    useState(1);


  // PDFビューアのコンポーネントを保持
  const [PdfViewer, setPdfViewer] =
    useState<PdfViewerComponent | null>(null);

  const [pdfViewerError, setPdfViewerError] =
    useState("");

  const [pdfViewerRetry, setPdfViewerRetry] =
    useState(0);


  // ログアウト関数の最新の参照を保持
  const logoutRef = useRef(logout);

  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);


  // デバッグ：詳細ページの生存期間
  useEffect(() => {

    console.count("[RecordDetail] MOUNT");

    return () => {
      console.count("[RecordDetail] UNMOUNT");
    };

  }, []);


  // PDFビューアをブラウザ側で読み込む
  useEffect(() => {

    let cancelled = false;

    setPdfViewerError("");

    async function loadPdfViewer() {

      try {

        const module = await import(
          "../../../../components/viewer/PdfViewer"
        );

        if (cancelled) return;

        // コンポーネントそのものを状態に保存
        setPdfViewer(() => module.default);

        console.log(
          "[RecordDetail] PDF viewer imported"
        );

      } catch (err) {

        if (cancelled) return;

        console.error(
          "[RecordDetail] PDF viewer import error:",
          err
        );

        setPdfViewerError(
          "PDFビューアの読み込みに失敗しました。"
        );

      }
    }

    void loadPdfViewer();

    return () => {
      cancelled = true;
    };

  }, [pdfViewerRetry]);


  // 記録情報の取得
  useEffect(() => {

    if (!token) return;

    if (
      !Number.isSafeInteger(recordId) ||
      recordId < 1
    ) {
      setRecord(null);
      setError("記録IDが正しくありません。");
      setLoading(false);
      return;
    }

    const accessToken = token;

    let cancelled = false;

    async function loadRecord() {

      console.count("[RecordDetail] loadRecord");

      setLoading(true);
      setError("");
      setRecord(null);
      setCurrentPage(1);

      try {

        const data = await getRecord(
          recordId,
          accessToken
        );

        if (cancelled) return;

        setRecord(data);

      } catch (err) {

        if (cancelled) return;

        if (err instanceof ApiError) {

          if (err.status === 401) {
            logoutRef.current();
            return;
          }

          if (err.status === 404) {
            setError(
              "記録が存在しないか、閲覧する権限がありません。"
            );
            return;
          }

        }

        setError(
          "記録の取得に失敗しました。"
        );

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }
    }

    void loadRecord();

    return () => {
      cancelled = true;
    };

  }, [
    recordId,
    token,
    reloadCount,
  ]);


  return (
    <div className="record-detail-page fade-in">

      <Link
        href="/records"
        className="record-back-link"
      >
        <ArrowLeft size={18} />
        記録一覧に戻る
      </Link>


      {loading ? (

        <div className="records-state">

          <LoaderCircle
            size={32}
            className="auth-spinner"
          />

          <p>記録を読み込んでいます...</p>

        </div>

      ) : error ? (

        <div className="records-state">

          <AlertCircle
            size={40}
            className="records-error-icon"
          />

          <p role="alert">{error}</p>

          <button
            type="button"
            className="auth-secondary-button"
            onClick={() =>
              setReloadCount(
                (previous) => previous + 1
              )
            }
          >
            <RefreshCw size={16} />
            再試行
          </button>

        </div>

      ) : record && token && (

        <>

          {/* 記録情報 */}
          <header className="record-detail-heading">

            <h1>{record.title}</h1>

            <div className="record-detail-meta">

              <span>
                <CalendarDays size={16} />
                {formatDate(record.created_at)}
              </span>

              <span>
                {record.file_type === "pdf" ? (
                  <>
                    <FileText size={16} />
                    PDF
                  </>
                ) : (
                  <>
                    <ImageIcon size={16} />
                    写真
                  </>
                )}
              </span>

              {record.file_type === "pdf" && (
                <span>
                  {record.page_count}ページ
                </span>
              )}

            </div>

          </header>


          {/* ビューア領域 */}
          <section className="record-viewer-card">

            {record.file_type === "image" ? (

              <ImageViewer
                key={record.id}
                record={record}
                token={token}
                onUnauthorized={logout}
              />

            ) : pdfViewerError ? (

              <div className="record-viewer-placeholder">

                <AlertCircle size={40} />

                <p role="alert">
                  {pdfViewerError}
                </p>

                <button
                  type="button"
                  className="auth-secondary-button"
                  onClick={() =>
                    setPdfViewerRetry(
                      (previous) => previous + 1
                    )
                  }
                >
                  <RefreshCw size={16} />
                  再試行
                </button>

              </div>

            ) : PdfViewer ? (

              <PdfViewer
                key={record.id}
                record={record}
                token={token}
                onUnauthorized={logout}
                onPageChange={setCurrentPage}
              />

            ) : (

              <div className="record-viewer-placeholder">

                <LoaderCircle
                  size={32}
                  className="auth-spinner"
                />

                <p>
                  PDFビューアを準備しています...
                </p>

              </div>

            )}

          </section>


          {/* メモ領域 */}
          <section className="record-memo-section">

            <div className="section-heading">

              <h2>メモ</h2>

              {record.file_type === "pdf" && (
                <span className="memo-current-page">
                  {currentPage}ページ目
                </span>
              )}

            </div>

            <div className="record-memo-placeholder">

              <p>まだメモがありません</p>

            </div>

          </section>

        </>

      )}

    </div>
  );
}