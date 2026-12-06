"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  LoaderCircle,
  ImageOff,
  RefreshCw,
} from "lucide-react";

import ViewerToolbar from "./ViewerToolbar";
import MarkerLayer from "../memos/MarkerLayer";

import { getRecordFile } from "../../lib/records";
import { ApiError } from "../../lib/api";

import type {
  RecordData,
  ViewerMarkerProps,
} from "../../types";


interface ImageViewerProps extends ViewerMarkerProps {
  record: RecordData;
  token: string;
  onUnauthorized: () => void;
}


const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;


export default function ImageViewer({
  record,
  token,
  onUnauthorized,

  memos,
  showMarkers,
  placingMarker,
  selectedMemoId,
  pendingPosition,
  onMarkerClick,
  onPositionSelect,
  onToggleMarkers,
}: ImageViewerProps) {

  const [imageUrl, setImageUrl] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [zoom, setZoom] =
    useState(100);

  const [reloadCount, setReloadCount] =
    useState(0);

  const [imageWidth, setImageWidth] =
    useState(0);

  const [imageHeight, setImageHeight] =
    useState(0);

  const [containerWidth, setContainerWidth] =
    useState(0);

  const [containerHeight, setContainerHeight] =
    useState(0);

  const viewportRef =
    useRef<HTMLDivElement>(null);


  // 表示領域のサイズを監視
  useEffect(() => {

    const viewport = viewportRef.current;

    if (!viewport) return;

    function updateSize() {

      if (!viewport) return;

      setContainerWidth(viewport.clientWidth);
      setContainerHeight(viewport.clientHeight);

    }

    updateSize();

    const observer =
      new ResizeObserver(updateSize);

    observer.observe(viewport);

    return () => {
      observer.disconnect();
    };

  }, []);


  // 認証付き画像ファイルの取得
  useEffect(() => {

    const controller =
      new AbortController();

    let objectUrl: string | null = null;

    async function loadImage() {

      setLoading(true);
      setError("");
      setImageUrl(null);
      setImageWidth(0);
      setImageHeight(0);
      setZoom(100);

      try {

        const blob = await getRecordFile(
          record.id,
          token,
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        objectUrl = URL.createObjectURL(blob);

        setImageUrl(objectUrl);

      } catch (err) {

        if (controller.signal.aborted) {
          return;
        }

        if (err instanceof ApiError) {

          if (err.status === 401) {
            onUnauthorized();
            return;
          }

          if (err.status === 404) {

            setError(
              "画像ファイルが見つからないか、閲覧する権限がありません。"
            );

            return;
          }
        }

        setError(
          "画像の取得に失敗しました。"
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }

    void loadImage();

    return () => {

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }

    };

  }, [
    record.id,
    token,
    reloadCount,
    onUnauthorized,
  ]);


  // 元画像の縦横比を維持して表示サイズを計算
  const fitScale =
    imageWidth > 0 &&
    imageHeight > 0 &&
    containerWidth > 0 &&
    containerHeight > 0
      ? Math.min(
          containerWidth / imageWidth,
          containerHeight / imageHeight,
          1
        )
      : 0;


  const displayWidth =
    imageWidth * fitScale * (zoom / 100);

  const displayHeight =
    imageHeight * fitScale * (zoom / 100);


  // 画像の表示サイズが確定しているか
  const imageReady =
    !loading &&
    !error &&
    imageUrl !== null &&
    displayWidth > 0 &&
    displayHeight > 0;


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

    setReloadCount(
      (previous) => previous + 1
    );

  }


  return (

    <div className="image-viewer">

      <div
        className="viewer-viewport"
        ref={viewportRef}
      >

        {loading ? (

          <div className="viewer-state">

            <LoaderCircle
              size={32}
              className="auth-spinner"
            />

            <p>画像を読み込んでいます...</p>

          </div>

        ) : error ? (

          <div className="viewer-state">

            <ImageOff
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

        ) : imageUrl && (

          <div className="viewer-scroll-content">

            <div
              className="viewer-image-stage"

              style={{
                width: displayWidth || 1,
                height: displayHeight || 1,
              }}
            >

              <img
                src={imageUrl}
                alt={record.title}
                className="viewer-image"
                draggable={false}

                onLoad={(event) => {

                  setImageWidth(
                    event.currentTarget.naturalWidth
                  );

                  setImageHeight(
                    event.currentTarget.naturalHeight
                  );

                }}

                onError={() => {

                  setError(
                    "画像を表示できませんでした。"
                  );

                }}
              />


              {/* 画像上のマーカーレイヤー */}
              {imageReady && (

                <MarkerLayer
                  memos={memos}
                  showMarkers={showMarkers}
                  placingMarker={placingMarker}
                  selectedMemoId={selectedMemoId}
                  pendingPosition={pendingPosition}
                  onMarkerClick={onMarkerClick}
                  onPositionSelect={onPositionSelect}
                />

              )}

            </div>

          </div>

        )}

      </div>


      {imageReady && (

        <>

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
              {imageWidth} × {imageHeight} px
            </span>

          </div>

        </>

      )}

    </div>

  );
}