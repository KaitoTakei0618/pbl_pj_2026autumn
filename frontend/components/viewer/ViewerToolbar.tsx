
"use client";

import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  EyeOff,
} from "lucide-react";


interface ViewerToolbarProps {
  zoom: number;
  minZoom: number;
  maxZoom: number;

  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;

  showMarkers?: boolean;
  onToggleMarkers?: () => void;
}


export default function ViewerToolbar({
  zoom,
  minZoom,
  maxZoom,
  onZoomIn,
  onZoomOut,
  onReset,
  showMarkers = true,
  onToggleMarkers,
}: ViewerToolbarProps) {

  return (
    <div
      className="viewer-toolbar"
      role="group"
      aria-label="ビューアの操作"
    >

      <div className="viewer-zoom-controls">

        <button
          type="button"
          className="viewer-tool-button"
          onClick={onZoomOut}
          disabled={zoom <= minZoom}
          aria-label="縮小"
          title="縮小"
        >
          <ZoomOut size={20} />
        </button>

        <span
          className="viewer-zoom-value"
          aria-live="polite"
        >
          {zoom}%
        </span>

        <button
          type="button"
          className="viewer-tool-button"
          onClick={onZoomIn}
          disabled={zoom >= maxZoom}
          aria-label="拡大"
          title="拡大"
        >
          <ZoomIn size={20} />
        </button>

      </div>

      <div className="viewer-toolbar-divider" />

      <button
        type="button"
        className="viewer-tool-button"
        onClick={onReset}
        disabled={zoom === 100}
        title="拡大率をリセット"
      >
        <RotateCcw size={18} />
        <span>リセット</span>
      </button>

      {onToggleMarkers && (
        <>

          <div className="viewer-toolbar-divider" />

          <button
            type="button"
            className={`viewer-tool-button ${
              showMarkers ? "active" : ""
            }`}
            onClick={onToggleMarkers}
            aria-pressed={showMarkers}
            aria-label="マーカー表示"
          >
            {showMarkers ? (
              <>
                <EyeOff size={18} />
                <span>マーカーを非表示</span>
              </>
            ) : (
              <>
                <Eye size={18} />
                <span>マーカーを表示</span>
              </>
            )}
          </button>

        </>
      )}

    </div>
  );
}
