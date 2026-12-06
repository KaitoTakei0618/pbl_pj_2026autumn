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
import MemoList from "../../../../components/memos/MemoList";
import MemoCreateDialog from "../../../../components/memos/MemoCreateDialog";
import MemoWindow from "../../../../components/memos/MemoWindow";

import { useAuth } from "../../../../contexts/AuthContext";
import { useMemos } from "../../../../hooks/useMemos";

import { getRecord } from "../../../../lib/records";
import { ApiError } from "../../../../lib/api";

import type {
  RecordData,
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
  record: RecordData;
  token: string;
  onUnauthorized: () => void;
}


function RecordDetailContent({
  record,
  token,
  onUnauthorized,
}: RecordDetailContentProps) {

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


  // PDFビューアの動的読み込み
  const [PdfViewer, setPdfViewer] =
    useState<PdfViewerComponent | null>(null);

  const [pdfViewerError, setPdfViewerError] =
    useState("");

  const [pdfViewerRetry, setPdfViewerRetry] =
    useState(0);


  // メモ管理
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


  // PDFビューアをクライアント側で読み込む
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


  // 現在のページに対応するメモ
  const currentMemos = memos.filter(
    (memo) =>
      memo.page_number === currentPage
  );


  // 選択中のメモ
  const selectedMemo =
    currentMemos.find(
      (memo) => memo.id === selectedMemoId
    ) ?? null;


  // PDFのページ切り替え
  function handlePageChange(page: number) {

    setCurrentPage(page);

    setSelectedMemoId(null);

    setPlacingMarker(false);

    setPendingPosition(null);

    if (!memosSaving) {
      clearError();
    }

  }


  // マーカーの表示・非表示
  function handleToggleMarkers() {

    setShowMarkers((previous) => !previous);

    setPlacingMarker(false);

    setPendingPosition(null);

  }


  // マーカーまたはメモ一覧からメモを選択
  function handleMemoClick(memo: MemoData) {

    if (memosSaving) {
      return;
    }

    clearError();

    setSelectedMemoId(memo.id);

    setPlacingMarker(false);

    setPendingPosition(null);

  }


  // メモウィンドウを閉じる
  function handleCloseMemo() {

    setSelectedMemoId(null);

  }


  // マーカー配置モードの切り替え
  function handleAddMemo() {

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


  // 画像・PDF上のクリック位置を取得
  function handlePositionSelect(
    position: MarkerPosition
  ) {

    if (!placingMarker) {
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


  // マーカー配置キャンセル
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


  // メモ登録キャンセル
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

    if (memosSaving) {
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

    if (memosSaving) {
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


  // 写真・PDFビューア共通のマーカー情報
  const markerProps: ViewerMarkerProps = {

    memos: currentMemos,

    showMarkers,

    placingMarker,

    selectedMemoId,

    pendingPosition,

    onMarkerClick: handleMemoClick,

    onPositionSelect: handlePositionSelect,

    onToggleMarkers: handleToggleMarkers,

  };


  return (

    <>

      {/* 記録情報 */}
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

        </div>

      </div>


      {/* マーカー配置時の案内 */}
      {placingMarker && (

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


      {/* 記録ビューア */}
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

          selectedMemoId={selectedMemoId}
          placingMarker={placingMarker}

          onMemoClick={handleMemoClick}
          onAddMemo={handleAddMemo}
          onRetry={reloadMemos}
        />

      </section>


      {/* メモウィンドウ */}
      {selectedMemo && (

        <MemoWindow
          key={selectedMemo.id}

          memo={selectedMemo}

          saving={memosSaving}
          error={memosError}

          onUpdate={handleUpdateMemo}
          onDelete={handleDeleteMemo}

          onClearError={clearError}
          onClose={handleCloseMemo}
        />

      )}


      {/* メモ新規登録ダイアログ */}
      {pendingPosition && (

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
    useState<RecordData | null>(null);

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


  // デバッグ
  useEffect(() => {

    console.count("[RecordDetail] MOUNT");

    return () => {

      console.count("[RecordDetail] UNMOUNT");

    };

  }, []);


  // 記録情報の取得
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


  return (

    <div className="record-detail-page">

      <Link
        href="/records"
        className="record-detail-back"
      >

        <ArrowLeft size={18} />

        記録一覧に戻る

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

          </div>

        </div>

      ) : record && token && (

        <RecordDetailContent
          key={record.id}
          record={record}
          token={token}
          onUnauthorized={logout}
        />

      )}

    </div>

  );
}