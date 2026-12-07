"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type {
  PointerEvent,
  KeyboardEvent,
  FormEvent,
} from "react";

import {
  StickyNote,
  Minus,
  Square,
  X,
  GripHorizontal,
  Pencil,
  Trash2,
  Save,
  LoaderCircle,
  AlertCircle,
  Eye,
} from "lucide-react";

import MemoDeleteDialog from "./MemoDeleteDialog";
import AttachmentList from "./AttachmentList";

import type {
  MemoData,
  MemoUpdate,
} from "../../types";


interface MemoWindowProps {
  memo: MemoData;
  token: string;

  saving: boolean;
  error: string;

  readOnly?: boolean;

  onUnauthorized: () => void;

  onUpdate: (
    memoId: number,
    data: MemoUpdate
  ) => Promise<MemoData | null>;

  onDelete: (
    memoId: number
  ) => Promise<boolean>;

  onClearError: () => void;
  onClose: () => void;
}


interface Position {
  x: number;
  y: number;
}


interface WindowBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}


interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  windowX: number;
  windowY: number;
}


const WINDOW_WIDTH = 360;
const WINDOW_MARGIN = 12;

const MAX_TITLE_LENGTH = 100;
const MAX_CONTENT_LENGTH = 10000;


// =========================
// ウィンドウの移動可能範囲
// =========================

function getWindowBounds(): WindowBounds {

  const content =
    document.querySelector(".app-content");

  const main =
    document.querySelector(".page-content");

  const contentRect =
    content?.getBoundingClientRect();

  const mainRect =
    main?.getBoundingClientRect();

  const left = Math.max(
    0,
    contentRect?.left ?? 0,
    mainRect?.left ?? 0,
  );

  const top = Math.max(
    0,
    mainRect?.top ?? 0,
  );

  const right = Math.min(
    window.innerWidth,
    contentRect?.right ?? window.innerWidth,
    mainRect?.right ?? window.innerWidth,
  );

  return {
    left,
    top,
    right,
    bottom: window.innerHeight,
  };

}


function clampPosition(
  position: Position,
  width: number,
  height: number,
): Position {

  const bounds = getWindowBounds();

  const minX =
    bounds.left + WINDOW_MARGIN;

  const minY =
    bounds.top + WINDOW_MARGIN;

  const maxX = Math.max(
    minX,
    bounds.right - width - WINDOW_MARGIN,
  );

  const maxY = Math.max(
    minY,
    bounds.bottom - height - WINDOW_MARGIN,
  );

  return {
    x: Math.min(
      maxX,
      Math.max(minX, position.x),
    ),

    y: Math.min(
      maxY,
      Math.max(minY, position.y),
    ),
  };

}


// =========================
// メモウィンドウ
// =========================

export default function MemoWindow({
  memo,
  token,
  saving,
  error,
  readOnly = false,
  onUnauthorized,
  onUpdate,
  onDelete,
  onClearError,
  onClose,
}: MemoWindowProps) {

  const windowRef =
    useRef<HTMLElement>(null);

  const dragRef =
    useRef<DragState | null>(null);

  const initializedRef =
    useRef(false);

  const operationRef =
    useRef(false);


  const [position, setPosition] =
    useState<Position>({
      x: 0,
      y: 0,
    });

  const [ready, setReady] =
    useState(false);

  const [minimized, setMinimized] =
    useState(false);

  const [dragging, setDragging] =
    useState(false);


  // 編集状態
  const [editing, setEditing] =
    useState(false);

  const [draftTitle, setDraftTitle] =
    useState(memo.title);

  const [draftContent, setDraftContent] =
    useState(memo.content);

  const [validationError, setValidationError] =
    useState("");


  // メモ削除確認
  const [deleteDialogOpen, setDeleteDialogOpen] =
    useState(false);


  // 添付画像の更新状態
  const [attachmentBusy, setAttachmentBusy] =
    useState(false);


  const busy =
    saving || attachmentBusy;

  const isEditing =
    !readOnly && editing;

  const isDeleteDialogOpen =
    !readOnly && deleteDialogOpen;


  // =========================
  // ウィンドウの位置・サイズ
  // =========================

  useLayoutEffect(() => {

    const element = windowRef.current;

    if (!element) return;


    function updateGeometry() {

      if (!element) return;

      const bounds = getWindowBounds();

      const availableWidth = Math.max(
        1,
        bounds.right -
          bounds.left -
          WINDOW_MARGIN * 2,
      );

      const availableHeight = Math.max(
        1,
        bounds.bottom -
          bounds.top -
          WINDOW_MARGIN * 2,
      );


      element.style.width =
        `${Math.min(
          WINDOW_WIDTH,
          availableWidth,
        )}px`;

      element.style.maxHeight =
        `${availableHeight}px`;


      const rect =
        element.getBoundingClientRect();


      if (!initializedRef.current) {

        initializedRef.current = true;

        setPosition(
          clampPosition(
            {
              x:
                bounds.right -
                rect.width -
                24,

              y:
                bounds.top + 24,
            },
            rect.width,
            rect.height,
          )
        );

        setReady(true);

        return;

      }


      setPosition((previous) => {

        const next = clampPosition(
          previous,
          rect.width,
          rect.height,
        );

        if (
          next.x === previous.x &&
          next.y === previous.y
        ) {
          return previous;
        }

        return next;

      });

    }


    updateGeometry();


    const observer =
      new ResizeObserver(updateGeometry);

    observer.observe(element);


    const content =
      document.querySelector(".app-content");

    if (content) {
      observer.observe(content);
    }


    window.addEventListener(
      "resize",
      updateGeometry,
    );

    window.addEventListener(
      "scroll",
      updateGeometry,
      { passive: true },
    );


    return () => {

      observer.disconnect();

      window.removeEventListener(
        "resize",
        updateGeometry,
      );

      window.removeEventListener(
        "scroll",
        updateGeometry,
      );

    };

  }, [
    minimized,
    isEditing,
    readOnly,
  ]);


  // =========================
  // ドラッグ開始
  // =========================

  function handlePointerDown(
    event: PointerEvent<HTMLDivElement>
  ) {

    if (
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }

    const target = event.target;

    if (
      target instanceof Element &&
      target.closest("button")
    ) {
      return;
    }


    const element = windowRef.current;

    if (!element) return;


    const rect =
      element.getBoundingClientRect();

    event.preventDefault();

    event.currentTarget.setPointerCapture(
      event.pointerId
    );


    dragRef.current = {
      pointerId: event.pointerId,

      startX: event.clientX,
      startY: event.clientY,

      windowX: rect.left,
      windowY: rect.top,
    };


    setDragging(true);

  }


  // =========================
  // ドラッグ中
  // =========================

  function handlePointerMove(
    event: PointerEvent<HTMLDivElement>
  ) {

    const drag = dragRef.current;
    const element = windowRef.current;

    if (
      !drag ||
      !element ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }


    const deltaX =
      event.clientX - drag.startX;

    const deltaY =
      event.clientY - drag.startY;


    const rect =
      element.getBoundingClientRect();


    setPosition(
      clampPosition(
        {
          x: drag.windowX + deltaX,
          y: drag.windowY + deltaY,
        },
        rect.width,
        rect.height,
      )
    );

  }


  // =========================
  // ドラッグ終了
  // =========================

  function handlePointerEnd(
    event: PointerEvent<HTMLDivElement>
  ) {

    if (
      dragRef.current?.pointerId !==
      event.pointerId
    ) {
      return;
    }

    dragRef.current = null;

    setDragging(false);


    if (
      event.currentTarget.hasPointerCapture(
        event.pointerId
      )
    ) {

      event.currentTarget.releasePointerCapture(
        event.pointerId
      );

    }

  }


  // =========================
  // キーボードによる移動
  // =========================

  function handleKeyDown(
    event: KeyboardEvent<HTMLDivElement>
  ) {

    if (
      event.target !== event.currentTarget
    ) {
      return;
    }


    const element = windowRef.current;

    if (!element) return;


    const step = event.shiftKey ? 40 : 10;

    let dx = 0;
    let dy = 0;


    switch (event.key) {

      case "ArrowLeft":
        dx = -step;
        break;

      case "ArrowRight":
        dx = step;
        break;

      case "ArrowUp":
        dy = -step;
        break;

      case "ArrowDown":
        dy = step;
        break;

      default:
        return;

    }


    event.preventDefault();


    const rect =
      element.getBoundingClientRect();


    setPosition((previous) =>

      clampPosition(
        {
          x: previous.x + dx,
          y: previous.y + dy,
        },
        rect.width,
        rect.height,
      )

    );

  }


  // =========================
  // 編集開始
  // =========================

  function handleStartEdit() {

    if (
      readOnly ||
      busy ||
      operationRef.current
    ) {
      return;
    }

    onClearError();

    setValidationError("");
    setDraftTitle(memo.title);
    setDraftContent(memo.content);
    setEditing(true);

  }


  // =========================
  // 編集キャンセル
  // =========================

  function handleCancelEdit() {

    if (
      busy ||
      operationRef.current
    ) {
      return;
    }

    setDraftTitle(memo.title);
    setDraftContent(memo.content);
    setValidationError("");

    onClearError();

    setEditing(false);

  }


  // =========================
  // 編集内容保存
  // =========================

  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (
      readOnly ||
      busy ||
      operationRef.current
    ) {
      return;
    }


    setValidationError("");

    const title = draftTitle.trim();


    if (!title) {

      setValidationError(
        "タイトルを入力してください。"
      );

      return;

    }


    if (title.length > MAX_TITLE_LENGTH) {

      setValidationError(
        "タイトルは100文字以内で入力してください。"
      );

      return;

    }


    if (
      draftContent.length > MAX_CONTENT_LENGTH
    ) {

      setValidationError(
        "本文は10000文字以内で入力してください。"
      );

      return;

    }


    const data: MemoUpdate = {};


    if (title !== memo.title) {
      data.title = title;
    }

    if (draftContent !== memo.content) {
      data.content = draftContent;
    }


    if (Object.keys(data).length === 0) {

      setEditing(false);
      onClearError();

      return;

    }


    operationRef.current = true;


    try {

      const updatedMemo = await onUpdate(
        memo.id,
        data,
      );

      if (!updatedMemo) {
        return;
      }

      setDraftTitle(updatedMemo.title);
      setDraftContent(updatedMemo.content);
      setEditing(false);

    } finally {

      operationRef.current = false;

    }

  }


  // =========================
  // メモ削除確認
  // =========================

  function handleOpenDelete() {

    if (
      readOnly ||
      busy ||
      operationRef.current
    ) {
      return;
    }

    onClearError();
    setDeleteDialogOpen(true);

  }


  function handleCancelDelete() {

    if (
      busy ||
      operationRef.current
    ) {
      return;
    }

    setDeleteDialogOpen(false);
    onClearError();

  }


  // =========================
  // メモ削除
  // =========================

  async function handleDelete() {

    if (
      readOnly ||
      busy ||
      operationRef.current
    ) {
      return;
    }


    operationRef.current = true;


    try {

      const success = await onDelete(
        memo.id
      );

      if (!success) {
        return;
      }

      setDeleteDialogOpen(false);
      onClose();

    } finally {

      operationRef.current = false;

    }

  }


  // =========================
  // ウィンドウを閉じる
  // =========================

  function handleClose() {

    if (
      busy ||
      operationRef.current ||
      isEditing ||
      isDeleteDialogOpen
    ) {
      return;
    }

    onClearError();
    onClose();

  }


  // =========================
  // Escキー
  // =========================

  useEffect(() => {

    function handleEscape(
      event: globalThis.KeyboardEvent
    ) {

      if (
        event.key !== "Escape" ||
        busy ||
        operationRef.current ||
        document.querySelector("dialog[open]")
      ) {
        return;
      }


      if (isEditing) {

        setDraftTitle(memo.title);
        setDraftContent(memo.content);
        setValidationError("");

        onClearError();

        setEditing(false);

        return;

      }


      onClearError();
      onClose();

    }


    window.addEventListener(
      "keydown",
      handleEscape,
    );


    return () => {

      window.removeEventListener(
        "keydown",
        handleEscape,
      );

    };

  }, [
    busy,
    isEditing,
    memo.title,
    memo.content,
    onClearError,
    onClose,
  ]);


  const displayedError =
    validationError || error;


  return (
    <>

      <section
        ref={windowRef}
        className={[
          "memo-window",

          minimized
            ? "memo-window-minimized"
            : "",

          dragging
            ? "memo-window-dragging"
            : "",

          isEditing
            ? "memo-window-editing"
            : "",

        ].filter(Boolean).join(" ")}
        style={{
          left: position.x,
          top: position.y,
          visibility:
            ready ? "visible" : "hidden",
        }}
        role="dialog"
        aria-modal={false}
        aria-label={memo.title}
      >

        {/* タイトルバー */}
        <div
          className="memo-window-header"
          tabIndex={0}
          aria-label="メモウィンドウの移動。矢印キーでも移動できます。"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={handlePointerEnd}
          onKeyDown={handleKeyDown}
        >

          <div className="memo-window-heading">

            {isEditing ? (

              <Pencil size={18} />

            ) : (

              <StickyNote
                size={18}
                strokeWidth={1.6}
              />

            )}


            <h3 title={memo.title}>

              {isEditing
                ? "メモを編集中"
                : memo.title}

            </h3>

          </div>


          <GripHorizontal
            size={18}
            className="memo-window-grip"
            aria-hidden="true"
          />


          <div className="memo-window-controls">

            <button
              type="button"
              className="memo-window-control"
              aria-label={
                minimized
                  ? "メモを元のサイズに戻す"
                  : "メモを最小化"
              }
              title={
                minimized
                  ? "元に戻す"
                  : "最小化"
              }
              aria-expanded={!minimized}
              disabled={isEditing || busy}
              onClick={() => {
                setMinimized(
                  (previous) => !previous
                );
              }}
            >

              {minimized ? (
                <Square size={15} />
              ) : (
                <Minus size={18} />
              )}

            </button>


            <button
              type="button"
              className="memo-window-control memo-window-close"
              aria-label="メモを閉じる"
              title={
                isEditing
                  ? "編集を終了してから閉じてください"
                  : "閉じる"
              }
              disabled={isEditing || busy}
              onClick={handleClose}
            >
              <X size={19} />
            </button>

          </div>

        </div>


        {/* =========================
            編集モード
            ========================= */}

        {isEditing && !minimized && (

          <form
            className="memo-window-edit-form"
            onSubmit={handleSave}
          >

            <div className="memo-window-body">

              <div className="memo-create-field">

                <div className="memo-create-label">

                  <label htmlFor="memo-edit-title">
                    タイトル
                  </label>

                  <span className="memo-create-required">
                    必須
                  </span>

                </div>


                <input
                  id="memo-edit-title"
                  type="text"
                  value={draftTitle}
                  maxLength={MAX_TITLE_LENGTH}
                  disabled={busy}
                  required
                  autoFocus
                  onChange={(event) => {
                    setDraftTitle(
                      event.target.value
                    );
                    setValidationError("");
                  }}
                />


                <span className="memo-create-count">
                  {draftTitle.length}
                  {" / "}
                  {MAX_TITLE_LENGTH}
                </span>

              </div>


              <div className="memo-create-field">

                <div className="memo-create-label">

                  <label htmlFor="memo-edit-content">
                    本文
                  </label>

                </div>


                <textarea
                  id="memo-edit-content"
                  value={draftContent}
                  maxLength={MAX_CONTENT_LENGTH}
                  disabled={busy}
                  rows={6}
                  onChange={(event) => {
                    setDraftContent(
                      event.target.value
                    );
                    setValidationError("");
                  }}
                />


                <span className="memo-create-count">
                  {draftContent.length}
                  {" / "}
                  {MAX_CONTENT_LENGTH}
                </span>

              </div>


              {displayedError && (

                <div
                  className="memo-create-error"
                  role="alert"
                >
                  <AlertCircle size={18} />
                  <span>{displayedError}</span>
                </div>

              )}

            </div>


            <div className="memo-window-edit-actions">

              <button
                type="button"
                className="memo-create-cancel"
                disabled={busy}
                onClick={handleCancelEdit}
              >
                キャンセル
              </button>


              <button
                type="submit"
                className="memo-create-save"
                disabled={
                  busy ||
                  !draftTitle.trim()
                }
              >

                {saving ? (

                  <>
                    <LoaderCircle
                      size={16}
                      className="auth-spinner"
                    />
                    保存中...
                  </>

                ) : (

                  <>
                    <Save size={16} />
                    保存
                  </>

                )}

              </button>

            </div>

          </form>

        )}


        {/* =========================
            閲覧モード

            最小化・編集中も
            AttachmentListを維持する
            ========================= */}

        <div
          className="memo-window-read-panel"
          hidden={
            minimized || isEditing
          }
        >

          <div className="memo-window-body">

            {memo.content ? (

              <p className="memo-window-content">
                {memo.content}
              </p>

            ) : (

              <p className="memo-window-empty">
                本文はありません。
              </p>

            )}


            {/* 添付画像一覧 */}
            <AttachmentList
              memoId={memo.id}
              token={token}
              readOnly={readOnly}
              disabled={
                saving ||
                isEditing ||
                isDeleteDialogOpen ||
                minimized
              }
              onUnauthorized={onUnauthorized}
              onBusyChange={setAttachmentBusy}
            />

          </div>


          <div className="memo-window-footer">

            <span>
              {memo.page_number}ページ目のメモ
            </span>

            {readOnly && (

              <span className="memo-window-readonly">
                <Eye size={13} />
                閲覧のみ
              </span>

            )}

          </div>


          {/* 所有者のみ編集・削除可能 */}
          {!readOnly && (

            <div className="memo-window-actions">

              <button
                type="button"
                className="memo-window-action-button"
                disabled={busy}
                onClick={handleStartEdit}
              >
                <Pencil size={16} />
                編集
              </button>


              <button
                type="button"
                className="memo-window-action-button memo-window-delete-button"
                disabled={busy}
                onClick={handleOpenDelete}
              >
                <Trash2 size={16} />
                削除
              </button>

            </div>

          )}

        </div>

      </section>


      {isDeleteDialogOpen && (

        <MemoDeleteDialog
          memo={memo}
          saving={saving}
          error={error}
          onConfirm={handleDelete}
          onCancel={handleCancelDelete}
        />

      )}

    </>
  );
}