
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  ImageIcon,
  FileText,
  Ellipsis,
  Pencil,
  Trash2,
} from "lucide-react";

import RecordThumbnail from "./RecordThumbnail";

import type {
  RecordData,
} from "../../types";


interface RecordCardProps {
  record: RecordData;
  token: string;

  onEdit?: (record: RecordData) => void;
  onDelete?: (record: RecordData) => void;
}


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
    month: "2-digit",
    day: "2-digit",
  })
    .format(date)
    .replaceAll("/", ".");
}


export default function RecordCard({
  record,
  token,
  onEdit,
  onDelete,
}: RecordCardProps) {

  const [menuOpen, setMenuOpen] =
    useState(false);

  const menuRef =
    useRef<HTMLDivElement>(null);

  const menuButtonRef =
    useRef<HTMLButtonElement>(null);

  const isPdf =
    record.file_type === "pdf";


  // メニューの外側をクリックした場合
  useEffect(() => {
    if (!menuOpen) return;

    function handleOutsideClick(
      event: MouseEvent
    ) {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node
        )
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };

  }, [menuOpen]);


  function handleEdit() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
    onEdit?.(record);
  }


  function handleDelete() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
    onDelete?.(record);
  }


  return (
    <article
      className={`record-card ${
        menuOpen ? "menu-open" : ""
      }`}
    >

      {/* サムネイルから詳細画面へ遷移 */}
      <Link
        href={`/records/${record.id}`}
        className="record-thumbnail-link"
        aria-label={`${record.title}の詳細を開く`}
      >
        <RecordThumbnail
          record={record}
          token={token}
        />
      </Link>

      <div className="record-card-body">

        <div className="record-card-heading">

          {/* タイトルから詳細画面へ遷移 */}
          <h2
            className="record-card-title"
            title={record.title}
          >
            <Link
              href={`/records/${record.id}`}
              className="record-title-link"
            >
              {record.title}
            </Link>
          </h2>

          {(onEdit || onDelete) && (
            <div
              className="record-menu-wrapper"
              ref={menuRef}
            >

              <button
                ref={menuButtonRef}
                type="button"
                className="record-menu-button"
                onClick={() =>
                  setMenuOpen((previous) => !previous)
                }
                aria-label={`${record.title}の操作`}
                aria-expanded={menuOpen}
              >
                <Ellipsis size={21} />
              </button>

              {menuOpen && (
                <div className="record-menu">

                  {onEdit && (
                    <button
                      type="button"
                      className="record-menu-item"
                      onClick={handleEdit}
                    >
                      <Pencil size={16} />
                      タイトルを変更
                    </button>
                  )}

                  {onDelete && (
                    <button
                      type="button"
                      className="record-menu-item record-menu-delete"
                      onClick={handleDelete}
                    >
                      <Trash2 size={16} />
                      削除
                    </button>
                  )}

                </div>
              )}

            </div>
          )}

        </div>

        <time
          className="record-card-date"
          dateTime={record.created_at}
        >
          {formatDate(record.created_at)}
        </time>

        <div className="record-card-footer">

          <span
            className={[
              "record-type-label",
              isPdf
                ? "record-type-pdf"
                : "record-type-image",
            ].join(" ")}
          >
            {isPdf ? (
              <>
                <FileText size={14} />
                PDF
              </>
            ) : (
              <>
                <ImageIcon size={14} />
                写真
              </>
            )}
          </span>

          {isPdf && (
            <span className="record-page-count">
              {record.page_count}ページ
            </span>
          )}

        </div>

      </div>

    </article>
  );
}
