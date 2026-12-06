"use client";

import type {
  MouseEvent,
} from "react";

import type {
  MemoData,
  MarkerPosition,
} from "../../types";


interface MarkerLayerProps {

  memos: MemoData[];

  showMarkers: boolean;

  placingMarker: boolean;

  selectedMemoId?: number | null;

  pendingPosition?: MarkerPosition | null;

  onMarkerClick: (
    memo: MemoData
  ) => void;

  onPositionSelect: (
    position: MarkerPosition
  ) => void;
}


export default function MarkerLayer({
  memos,
  showMarkers,
  placingMarker,
  selectedMemoId = null,
  pendingPosition = null,
  onMarkerClick,
  onPositionSelect,
}: MarkerLayerProps) {


  // クリック位置を正規化座標へ変換
  function handleLayerClick(
    event: MouseEvent<HTMLDivElement>
  ) {

    if (!placingMarker) {
      return;
    }

    const rect =
      event.currentTarget.getBoundingClientRect();

    if (
      rect.width === 0 ||
      rect.height === 0
    ) {
      return;
    }

    const x =
      (event.clientX - rect.left)
      / rect.width;

    const y =
      (event.clientY - rect.top)
      / rect.height;

    const x_norm = Math.min(
      1,
      Math.max(0, x)
    );

    const y_norm = Math.min(
      1,
      Math.max(0, y)
    );

    onPositionSelect({
      x_norm,
      y_norm,
    });
  }


  return (

    <div
      className={
        placingMarker
          ? "marker-layer marker-layer-placing"
          : "marker-layer"
      }

      onClick={handleLayerClick}
    >

      {/* 登録済みマーカー */}
      {showMarkers && memos.map((memo) => (

        <button
          key={memo.id}

          type="button"

          className={
            selectedMemoId === memo.id
              ? "memo-marker memo-marker-active"
              : "memo-marker"
          }

          style={{
            left: `${memo.x_norm * 100}%`,
            top: `${memo.y_norm * 100}%`,
          }}

          aria-label={`${memo.title}を開く`}

          title={memo.title}

          onClick={(event) => {

            event.stopPropagation();

            if (!placingMarker) {
              onMarkerClick(memo);
            }

          }}
        />

      ))}


      {/* 登録前の仮マーカー */}
      {pendingPosition && (

        <div
          className="memo-marker memo-marker-pending"

          style={{
            left: `${pendingPosition.x_norm * 100}%`,
            top: `${pendingPosition.y_norm * 100}%`,
          }}

          aria-hidden="true"
        />

      )}

    </div>

  );
}