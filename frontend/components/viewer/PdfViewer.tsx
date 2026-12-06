"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Document,
  Page,
  pdfjs,
} from "react-pdf";

import {
  LoaderCircle,
  FileWarning,
  RefreshCw,
} from "lucide-react";

import ViewerToolbar from "./ViewerToolbar";
import PdfPageControls from "./PdfPageControls";
import MarkerLayer from "../memos/MarkerLayer";

import { getRecordFile } from "../../lib/records";
import { ApiError } from "../../lib/api";

import type {
  RecordData,
  ViewerMarkerProps,
} from "../../types";


pdfjs.GlobalWorkerOptions.workerSrc =
  new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();


interface PdfViewerProps extends ViewerMarkerProps {
  record: RecordData;
  token: string;
  onUnauthorized: () => void;
  onPageChange?: (page: number) => void;
}


interface PdfFileData {
  data: Uint8Array;
}


const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;


export default function PdfViewer({
  record,
  token,
  onUnauthorized,
  onPageChange,

  memos,
  showMarkers,
  placingMarker,
  selectedMemoId,
  pendingPosition,
  onMarkerClick,
  onPositionSelect,
  onToggleMarkers,
}: PdfViewerProps) {

  const [pdfFile, setPdfFile] =
    useState<PdfFileData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);

  const [pageNumber, setPageNumber] =
    useState(1);

  const [pageCount, setPageCount] =
    useState(0);

  const [zoom, setZoom] =
    useState(100);

  const [pageWidth, setPageWidth] =
    useState(0);

  const [pageHeight, setPageHeight] =
    useState(0);

  const [containerWidth, setContainerWidth] =
    useState(0);

  const [containerHeight, setContainerHeight] =
    useState(0);


  const viewportRef =
    useRef<HTMLDivElement>(null);

  const unauthorizedRef =
    useRef(onUnauthorized);


  // =========================
  // デバッグ：マウント・アンマウント
  // =========================

  useEffect(() => {

    console.count("[PdfViewer] MOUNT");

    return () => {
      console.count("[PdfViewer] UNMOUNT");
    };

  }, []);


  // =========================
  // デバッグ：依存変数の確認
  // =========================

  useEffect(() => {

    console.log("[PdfViewer] Dependencies", {
      recordId: record.id,
      reloadCount,
    });

  }, [record.id, reloadCount]);


  // JWTそのものは出力しない
  useEffect(() => {

    console.count("[PdfViewer] Token effect");

  }, [token]);


  // 最新のコールバックを保持
  useEffect(() => {

    unauthorizedRef.current =
      onUnauthorized;

  }, [onUnauthorized]);


  // 表示領域のサイズを監視
  useEffect(() => {

    const viewport = viewportRef.current;

    if (!viewport) return;

    function updateSize() {

      if (!viewport) return;

      const width = viewport.clientWidth;
      const height = viewport.clientHeight;

      setContainerWidth((previous) =>
        previous === width
          ? previous
          : width
      );

      setContainerHeight((previous) =>
        previous === height
          ? previous
          : height
      );

    }

    updateSize();

    const observer =
      new ResizeObserver(updateSize);

    observer.observe(viewport);

    return () => {
      observer.disconnect();
    };

  }, []);


  // 認証付きPDFファイル取得
  useEffect(() => {

    const controller =
      new AbortController();

    async function loadPdf() {

      console.count("[PdfViewer] loadPdf");

      setLoading(true);
      setError("");
      setPdfFile(null);

      setPageNumber(1);
      setPageCount(0);

      setPageWidth(0);
      setPageHeight(0);

      setZoom(100);

      try {

        const blob = await getRecordFile(
          record.id,
          token,
          controller.signal
        );

        const buffer =
          await blob.arrayBuffer();

        if (controller.signal.aborted) {
          return;
        }

        const data =
          new Uint8Array(buffer);

        // 参照が安定したオブジェクトを保存
        setPdfFile({ data });

      } catch (err) {

        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "[PdfViewer] Fetch error:",
          err
        );

        if (err instanceof ApiError) {

          if (err.status === 401) {
            unauthorizedRef.current();
            return;
          }

          if (err.status === 404) {

            setError(
              "PDFが見つからないか、閲覧する権限がありません。"
            );

            return;
          }

        }

        setError(
          "PDFの取得に失敗しました。"
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    }

    void loadPdf();

    return () => {

      console.count(
        "[PdfViewer] Fetch cleanup"
      );

      controller.abort();

    };

  }, [
    record.id,
    token,
    reloadCount,
  ]);


  // ページのアスペクト比を維持
  const fitScale =
    pageWidth > 0 &&
    pageHeight > 0 &&
    containerWidth > 0 &&
    containerHeight > 0
      ? Math.min(
          containerWidth / pageWidth,
          containerHeight / pageHeight
        )
      : 0;


  const displayWidth =
    pageWidth * fitScale * (zoom / 100);

  const displayHeight =
    pageHeight * fitScale * (zoom / 100);


  // ページの表示サイズが確定しているか
  const pageReady =
    !loading &&
    !error &&
    pdfFile !== null &&
    pageCount > 0 &&
    displayWidth > 0 &&
    displayHeight > 0;


  // 現在表示しているページのメモ
  const pageMemos = memos.filter(
    (memo) =>
      memo.page_number === pageNumber
  );


  function handlePageChange(nextPage: number) {

    if (
      !Number.isInteger(nextPage) ||
      nextPage < 1 ||
      nextPage > pageCount ||
      nextPage === pageNumber
    ) {
      return;
    }

    setPageWidth(0);
    setPageHeight(0);

    setPageNumber(nextPage);

    onPageChange?.(nextPage);

    viewportRef.current?.scrollTo({
      top: 0,
      left: 0,
    });

  }


  function handleZoomIn() {

    setZoom((previous) =>
      Math.min(
        previous + ZOOM_STEP,
        MAX_ZOOM
      )
    );

  }


  function handleZoomOut() {

    setZoom((previous) =>
      Math.max(
        previous - ZOOM_STEP,
        MIN_ZOOM
      )
    );

  }


  function handleReset() {

    setZoom(100);

  }


  function handleRetry() {

    onPageChange?.(1);

    setReloadCount(
      (previous) => previous + 1
    );

  }


  return (

    <div className="pdf-viewer">

      <div
        className="viewer-viewport pdf-viewport"
        ref={viewportRef}
      >

        {loading ? (

          <div className="viewer-state">

            <LoaderCircle
              size={32}
              className="auth-spinner"
            />

            <p>PDFを取得しています...</p>

          </div>

        ) : error ? (

          <div className="viewer-state">

            <FileWarning
              size={42}
              strokeWidth={1.3}
            />

            <p role="alert">{error}</p>

            <button
              type="button"
              className="auth-secondary-button"
              onClick={handleRetry}
            >

              <RefreshCw size={16} />

              再試行

            </button>

          </div>

        ) : pdfFile && (

          <div className="viewer-scroll-content">

            <Document
              file={pdfFile}
              className="pdf-document"

              onLoadSuccess={({ numPages }) => {

                console.log(
                  "[PdfViewer] Document loaded:",
                  numPages
                );

                setPageCount(numPages);

              }}

              onLoadError={(err) => {

                console.error(
                  "[PdfViewer] Document error:",
                  err
                );

                setError(
                  "PDFを読み込めませんでした。"
                );

              }}

              loading={

                <div className="pdf-render-loading">

                  <LoaderCircle
                    size={28}
                    className="auth-spinner"
                  />

                  <p>PDFを解析しています...</p>

                </div>

              }
            >

              {pageCount > 0 && (

                <div
                  className="viewer-pdf-stage"

                  style={{
                    width: displayWidth || 1,
                    height: displayHeight || 1,
                  }}
                >

                  <Page
                    key={pageNumber}
                    pageNumber={pageNumber}

                    width={
                      displayWidth > 0
                        ? displayWidth
                        : 1
                    }

                    renderTextLayer={false}
                    renderAnnotationLayer={false}

                    onLoadSuccess={(page) => {

                      const viewport =
                        page.getViewport({
                          scale: 1,
                        });

                      setPageWidth(viewport.width);
                      setPageHeight(viewport.height);

                    }}

                    onLoadError={(err) => {

                      console.error(
                        "[PdfViewer] Page error:",
                        err
                      );

                      setError(
                        "ページの読み込みに失敗しました。"
                      );

                    }}

                    onRenderError={(err) => {

                      console.error(
                        "[PdfViewer] Render error:",
                        err
                      );

                      setError(
                        "ページの描画に失敗しました。"
                      );

                    }}

                    loading={

                      <LoaderCircle
                        size={24}
                        className="auth-spinner"
                      />

                    }
                  />


                  {/* PDFページ上のマーカーレイヤー */}
                  {pageReady && (

                    <MarkerLayer
                      memos={pageMemos}
                      showMarkers={showMarkers}
                      placingMarker={placingMarker}
                      selectedMemoId={selectedMemoId}
                      pendingPosition={pendingPosition}
                      onMarkerClick={onMarkerClick}
                      onPositionSelect={onPositionSelect}
                    />

                  )}

                </div>

              )}

            </Document>

          </div>

        )}

      </div>


      {!loading &&
        !error &&
        pdfFile &&
        pageCount > 0 && (

          <>

            <PdfPageControls
              key={pageNumber}
              pageNumber={pageNumber}
              pageCount={pageCount}
              onPageChange={handlePageChange}
            />


            <ViewerToolbar
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onReset={handleReset}

              showMarkers={showMarkers}
              onToggleMarkers={onToggleMarkers}
            />


            <div className="viewer-file-info">

              <span>
                {record.original_filename}
              </span>

              <span>
                {pageNumber} / {pageCount}ページ
              </span>

            </div>

          </>

        )}

    </div>

  );
}