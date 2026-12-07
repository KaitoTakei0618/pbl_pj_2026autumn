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
  Eye,
} from "lucide-react";

import ImageViewer from "../../../../components/viewer/ImageViewer";
import MemoList from "../../../../components/memos/MemoList";
import MemoCreateDialog from "../../../../components/memos/MemoCreateDialog";
import MemoWindow from "../../../../components/memos/MemoWindow";

import { useAuth } from "../../../../contexts/AuthContext";
import { useMemos } from "../../../../hooks/useMemos";

import { getRecord } from "../../../../lib/records";
import { ApiError } from "../../../../lib/api";

import type {
  RecordDetailData,
  MemoData,
  MemoCreate,
  MemoUpdate,
  MarkerPosition,
  ViewerMarkerProps,
} from "../../../../types";


type PdfViewerComponent =
  typeof import(
    "../../../../components/viewer/PdfViewer"
  ).default;


function formatDate(value: string) {

  const normalized =
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value}Z`;

  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(normalized));

}


// =========================
// 記録詳細コンテンツ
// =========================

interface RecordDetailContentProps {
  record: RecordDetailData;
  token: string;
  onUnauthorized: () => void;
}


function RecordDetailContent({
  record,
  token,
  onUnauthorized,
}: RecordDetailContentProps) {

  // 所有者以外は閲覧専用
  const readOnly =
    record.is_owner !== true;


  const [currentPage, setCurrentPage] =
    useState(1);

  const [showMarkers, setShowMarkers] =
    useState(true);

  const [selectedMemoId, setSelectedMemoId] =
    useState<number | null>(null);

  const [placingMarker, setPlacingMarker] =
    useState(false);

  const [pendingPosition, setPendingPosition] =
    useState<MarkerPosition | null>(null);


  const [PdfViewer, setPdfViewer] =
    useState<PdfViewerComponent | null>(null);

  const [pdfViewerError, setPdfViewerError] =
    useState("");

  const [pdfViewerRetry, setPdfViewerRetry] =
    useState(0);


  const {
    memos,
    loading: memosLoading,
    saving: memosSaving,
    error: memosError,

    addMemo,
    editMemo,
    removeMemo,

    reload: reloadMemos,
    clearError,

  } = useMemos({
    recordId: record.id,
    token,
    onUnauthorized,
  });


  // =========================
  // PDFビューアの動的読み込み
  // =========================

  useEffect(() => {

    if (record.file_type !== "pdf") {
      return;
    }

    let cancelled = false;


    async function loadPdfViewer() {

      setPdfViewerError("");

      try {

        const module = await import(
          "../../../../components/viewer/PdfViewer"
        );

        if (cancelled) {
          return;
        }

        setPdfViewer(() => module.default);

        console.log(
          "[RecordDetail] PdfViewer imported"
        );

      } catch (err) {

        if (cancelled) {
          return;
        }

        console.error(
          "[RecordDetail] PdfViewer import error:",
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

  }, [
    record.file_type,
    pdfViewerRetry,
  ]);


  const currentMemos = memos.filter(
    (memo) =>
      memo.page_number === currentPage
  );


  const selectedMemo =
    currentMemos.find(
      (memo) => memo.id === selectedMemoId
    ) ?? null;


  // =========================
  // PDFページ切り替え
  // =========================

  function handlePageChange(page: number) {

    setCurrentPage(page);
    setSelectedMemoId(null);
    setPlacingMarker(false);
    setPendingPosition(null);

    if (!memosSaving) {
      clearError();
    }

  }


  // =========================
  // マーカー表示切り替え
  // =========================

  function handleToggleMarkers() {

    setShowMarkers((previous) => !previous);

    setPlacingMarker(false);
    setPendingPosition(null);

  }


  // =========================
  // メモ選択
  // =========================

  function handleMemoClick(memo: MemoData) {

    if (memosSaving) {
      return;
    }

    clearError();

    setSelectedMemoId(memo.id);
    setPlacingMarker(false);
    setPendingPosition(null);

  }


  function handleCloseMemo() {

    setSelectedMemoId(null);

  }


  // =========================
  // マーカー配置
  // =========================

  function handleAddMemo() {

    if (readOnly) {
      return;
    }


    if (placingMarker) {

      setPlacingMarker(false);
      setPendingPosition(null);

      return;

    }


    if (
      memosLoading ||
      memosSaving ||
      memosError ||
      pendingPosition ||
      currentMemos.length >= 2
    ) {
      return;
    }


    clearError();

    setSelectedMemoId(null);
    setPendingPosition(null);
    setShowMarkers(true);
    setPlacingMarker(true);

  }


  function handlePositionSelect(
    position: MarkerPosition
  ) {

    if (
      readOnly ||
      !placingMarker
    ) {
      return;
    }


    if (
      memosLoading ||
      memosSaving ||
      memosError ||
      currentMemos.length >= 2
    ) {

      setPlacingMarker(false);
      setPendingPosition(null);

      return;

    }


    clearError();

    setPendingPosition(position);
    setPlacingMarker(false);

  }


  function handleCancelPlacement() {

    setPlacingMarker(false);
    setPendingPosition(null);

  }


  // =========================
  // メモ新規登録
  // =========================

  async function handleCreateMemo(
    data: MemoCreate
  ): Promise<void> {

    if (
      readOnly ||
      !pendingPosition ||
      memosLoading ||
      memosSaving
    ) {
      return;
    }


    const memo = await addMemo(data);

    if (!memo) {
      return;
    }


    setPendingPosition(null);
    setPlacingMarker(false);
    setShowMarkers(true);
    setSelectedMemoId(memo.id);

  }


  function handleCancelCreate() {

    if (memosSaving) {
      return;
    }

    setPendingPosition(null);
    setPlacingMarker(false);

    clearError();

  }


  // =========================
  // メモ更新
  // =========================

  async function handleUpdateMemo(
    memoId: number,
    data: MemoUpdate,
  ): Promise<MemoData | null> {

    if (
      readOnly ||
      memosSaving
    ) {
      return null;
    }

    return await editMemo(
      memoId,
      data,
    );

  }


  // =========================
  // メモ削除
  // =========================

  async function handleDeleteMemo(
    memoId: number
  ): Promise<boolean> {

    if (
      readOnly ||
      memosSaving
    ) {
      return false;
    }


    const success = await removeMemo(
      memoId
    );


    if (success) {

      setSelectedMemoId((previous) =>
        previous === memoId
          ? null
          : previous
      );

    }

    return success;

  }


  // =========================
  // ビューアに渡すマーカー情報
  // =========================

  const markerProps: ViewerMarkerProps = {

    memos: currentMemos,

    showMarkers,

    placingMarker:
      !readOnly && placingMarker,

    selectedMemoId,

    pendingPosition:
      readOnly ? null : pendingPosition,

    onMarkerClick: handleMemoClick,

    onPositionSelect: handlePositionSelect,

    onToggleMarkers: handleToggleMarkers,

  };


  return (
    <>

      <div className="record-detail-heading">

        <h1>{record.title}</h1>


        <div className="record-detail-meta">

          <span>

            {record.file_type === "image" ? (

              <ImageIcon size={16} />

            ) : (

              <FileText size={16} />

            )}

            {record.file_type === "image"
              ? "写真"
              : "PDF"}

          </span>


          <span>

            <CalendarDays size={16} />

            {formatDate(record.created_at)}

          </span>


          {record.file_type === "pdf" && (

            <span>
              {record.page_count}ページ
            </span>

          )}


          {readOnly && (

            <span className="record-detail-readonly-badge">

              <Eye size={15} />

              閲覧専用

            </span>

          )}

        </div>

      </div>


      {/* 閲覧専用の説明 */}
      {readOnly && (

        <div
          className="record-readonly-notice"
          role="status"
        >

          <Eye size={21} />

          <div>

            <strong>
              共有された記録
            </strong>

            <p>
              この記録は閲覧専用です。
              写真やPDF、メモ、添付画像を閲覧できます。
            </p>

          </div>

        </div>

      )}


      {/* マーカー配置モード */}
      {!readOnly && placingMarker && (

        <div
          className="marker-placement-notice"
          role="status"
        >

          <div>

            <strong>
              マーカー配置モード
            </strong>

            <p>
              写真またはPDF上の好きな位置をクリックしてください。
            </p>

          </div>


          <button
            type="button"
            className="auth-secondary-button"
            onClick={handleCancelPlacement}
          >
            キャンセル
          </button>

        </div>

      )}


      {/* 写真・PDFビューア */}
      <section className="record-viewer-card">

        {record.file_type === "image" ? (

          <ImageViewer
            key={record.id}
            record={record}
            token={token}
            onUnauthorized={onUnauthorized}
            {...markerProps}
          />

        ) : pdfViewerError ? (

          <div className="record-viewer-placeholder">

            <AlertCircle size={36} />

            <p role="alert">
              {pdfViewerError}
            </p>

            <button
              type="button"
              className="auth-secondary-button"
              onClick={() => {
                setPdfViewerRetry(
                  (previous) => previous + 1
                );
              }}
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
            onUnauthorized={onUnauthorized}
            onPageChange={handlePageChange}
            {...markerProps}
          />

        ) : (

          <div className="record-viewer-placeholder">

            <LoaderCircle
              size={32}
              className="auth-spinner"
            />

            <p>
              PDFビューアを読み込んでいます...
            </p>

          </div>

        )}

      </section>


      {/* メモ一覧 */}
      <section className="record-memo-section">

        <div className="record-memo-heading">

          <h2>メモ</h2>

          {record.file_type === "pdf" && (

            <span>
              {currentPage}ページ目
            </span>

          )}

        </div>


        <MemoList
          memos={currentMemos}
          loading={memosLoading}
          saving={memosSaving}
          error={
            pendingPosition || selectedMemo
              ? ""
              : memosError
          }
          readOnly={readOnly}
          selectedMemoId={selectedMemoId}
          placingMarker={
            !readOnly && placingMarker
          }
          onMemoClick={handleMemoClick}
          onAddMemo={handleAddMemo}
          onRetry={reloadMemos}
        />

      </section>


      {/* メモウィンドウ */}
      {selectedMemo && (

        <MemoWindow
          key={`${selectedMemo.id}-${readOnly}`}
          memo={selectedMemo}
          token={token}
          saving={memosSaving}
          error={memosError}
          readOnly={readOnly}
          onUnauthorized={onUnauthorized}
          onUpdate={handleUpdateMemo}
          onDelete={handleDeleteMemo}
          onClearError={clearError}
          onClose={handleCloseMemo}
        />

      )}


      {/* 所有者のみメモ登録可能 */}
      {!readOnly && pendingPosition && (

        <MemoCreateDialog
          pageNumber={currentPage}
          position={pendingPosition}
          saving={memosSaving}
          error={memosError}
          onSubmit={handleCreateMemo}
          onCancel={handleCancelCreate}
        />

      )}

    </>
  );

}


// =========================
// 記録詳細ページ
// =========================

export default function RecordDetailPage() {

  const params = useParams();

  const { token, logout } = useAuth();

  const recordId = Number(params.id);


  const [record, setRecord] =
    useState<RecordDetailData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);


  const logoutRef =
    useRef(logout);


  useEffect(() => {

    logoutRef.current = logout;

  }, [logout]);


  useEffect(() => {

    console.count("[RecordDetail] MOUNT");

    return () => {

      console.count("[RecordDetail] UNMOUNT");

    };

  }, []);


  // =========================
  // 記録詳細の取得
  // =========================

  useEffect(() => {

    if (!token) {
      return;
    }


    if (
      !Number.isSafeInteger(recordId) ||
      recordId < 1
    ) {

      setRecord(null);
      setError("無効な記録IDです。");
      setLoading(false);

      return;

    }


    let cancelled = false;

    const accessToken = token;


    async function loadRecord() {

      setLoading(true);
      setError("");
      setRecord(null);


      try {

        const data = await getRecord(
          recordId,
          accessToken
        );


        if (cancelled) {
          return;
        }

        setRecord(data);


      } catch (err) {

        if (cancelled) {
          return;
        }


        if (err instanceof ApiError) {

          if (err.status === 401) {

            logoutRef.current();

            return;

          }


          if (err.status === 404) {

            setError(
              "記録が見つからないか、閲覧する権限がありません。"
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


  function handleRetry() {

    setReloadCount(
      (previous) => previous + 1
    );

  }


  const isSharedRecord =
    record !== null &&
    record.is_owner !== true;


  return (
    <div className="record-detail-page">

      <Link
        href={
          isSharedRecord
            ? "/shared"
            : "/records"
        }
        className="record-detail-back"
      >

        <ArrowLeft size={18} />

        {isSharedRecord
          ? "共有ページに戻る"
          : "記録一覧に戻る"}

      </Link>


      {loading ? (

        <div className="record-viewer-card">

          <div className="record-viewer-placeholder">

            <LoaderCircle
              size={32}
              className="auth-spinner"
            />

            <p>
              記録を読み込んでいます...
            </p>

          </div>

        </div>

      ) : error ? (

        <div className="record-viewer-card">

          <div className="record-viewer-placeholder">

            <AlertCircle size={36} />

            <p role="alert">
              {error}
            </p>

            <button
              type="button"
              className="auth-secondary-button"
              onClick={handleRetry}
            >
              <RefreshCw size={16} />
              再試行
            </button>

            <Link
              href="/shared"
              className="auth-secondary-button"
            >
              共有ページへ
            </Link>

          </div>

        </div>

      ) : record && token && (

        <RecordDetailContent
          key={`${record.id}-${record.is_owner}`}
          record={record}
          token={token}
          onUnauthorized={logout}
        />

      )}

    </div>
  );

}