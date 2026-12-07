"use client";

import {
  StickyNote,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Plus,
} from "lucide-react";

import type { MemoData } from "../../types";


interface MemoListProps {
  memos: MemoData[];
  loading: boolean;
  saving: boolean;
  error: string;

  readOnly?: boolean;

  selectedMemoId: number | null;
  placingMarker: boolean;

  onMemoClick: (memo: MemoData) => void;
  onAddMemo: () => void;
  onRetry: () => void;
}


const MAX_MEMOS = 2;


export default function MemoList({
  memos,
  loading,
  saving,
  error,
  readOnly = false,
  selectedMemoId,
  placingMarker,
  onMemoClick,
  onAddMemo,
  onRetry,
}: MemoListProps) {

  const sortedMemos = [...memos].sort(
    (a, b) => a.slot - b.slot
  );

  const canAddMemo =
    !readOnly &&
    !loading &&
    !saving &&
    !error &&
    memos.length < MAX_MEMOS;


  return (
    <div className="memo-list">

      {/* メモ一覧の操作領域 */}
      <div className="memo-list-toolbar">

        <span className="memo-list-count">
          {readOnly
            ? `${memos.length}件`
            : `${memos.length} / ${MAX_MEMOS}件`}
        </span>

        {!readOnly && (

          <button
            type="button"
            className={
              placingMarker
                ? "memo-add-button memo-add-button-active"
                : "memo-add-button"
            }
            disabled={
              !placingMarker && !canAddMemo
            }
            onClick={onAddMemo}
          >

            <Plus size={17} />

            {placingMarker
              ? "配置をキャンセル"
              : "メモを追加"}

          </button>

        )}

      </div>


      {/* 読み込み中 */}
      {loading ? (

        <div className="memo-list-state">

          <LoaderCircle
            size={26}
            className="auth-spinner"
          />

          <p>メモを読み込んでいます...</p>

        </div>

      ) : error ? (

        <div className="memo-list-state">

          <AlertCircle size={26} />

          <p role="alert">{error}</p>

          <button
            type="button"
            className="auth-secondary-button"
            onClick={onRetry}
            disabled={saving}
          >
            <RefreshCw size={15} />
            再試行
          </button>

        </div>

      ) : sortedMemos.length === 0 ? (

        <div className="memo-list-state">

          <StickyNote
            size={30}
            strokeWidth={1.3}
          />

          <p>まだメモがありません</p>

        </div>

      ) : (

        <div className="memo-list-grid">

          {sortedMemos.map((memo) => (

            <button
              key={memo.id}
              type="button"
              className={
                selectedMemoId === memo.id
                  ? "memo-list-card memo-list-card-active"
                  : "memo-list-card"
              }
              onClick={() => onMemoClick(memo)}
              aria-pressed={
                selectedMemoId === memo.id
              }
            >

              <div className="memo-list-card-heading">

                <StickyNote
                  size={18}
                  strokeWidth={1.5}
                />

                <h3>{memo.title}</h3>

              </div>

              <p>
                {memo.content || "本文なし"}
              </p>

            </button>

          ))}

        </div>

      )}

    </div>
  );
}