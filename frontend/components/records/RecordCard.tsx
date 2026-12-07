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
  Share2,
  Trash2,
  Users,
  UserRound,
  Eye,
} from "lucide-react";

import RecordThumbnail from "./RecordThumbnail";

import type {
  RecordData,
  RecordShareData,
  UserPublicData,
} from "../../types";


export type RecordCardShareInfo =
  | {
      type: "sent";
      shares: RecordShareData[];
    }
  | {
      type: "received";
      owner: UserPublicData;
    };


interface RecordCardProps {
  record: RecordData;
  token: string;

  shareInfo?: RecordCardShareInfo;

  onEdit?: (record: RecordData) => void;
  onShare?: (record: RecordData) => void;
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
  shareInfo,
  onEdit,
  onShare,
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

  const isReceived =
    shareInfo?.type === "received";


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
    if (isReceived) return;

    setMenuOpen(false);
    menuButtonRef.current?.focus();
    onEdit?.(record);
  }


  function handleShare() {
    if (isReceived) return;

    setMenuOpen(false);
    menuButtonRef.current?.focus();
    onShare?.(record);
  }


  function handleDelete() {
    if (isReceived) return;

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

          {!isReceived &&
            (onEdit || onShare || onDelete) && (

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

                  {onShare && (
                    <button
                      type="button"
                      className="record-menu-item"
                      onClick={handleShare}
                    >
                      <Share2 size={16} />
                      {shareInfo?.type === "sent"
                        ? "共有を管理"
                        : "共有する"}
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


        {/* 自分が共有している記録 */}

        {shareInfo?.type === "sent" && (

          <div className="record-card-share-info">

            <div className="record-card-share-heading">

              <Users size={16} />

              <span>共有相手</span>

              <span className="record-card-share-count">
                {shareInfo.shares.length}人
              </span>

            </div>

            <div className="record-card-share-names">

              {shareInfo.shares
                .slice(0, 3)
                .map((share) => (

                  <span
                    key={share.id}
                    className="record-card-share-name"
                    title={share.user.display_name}
                  >
                    <UserRound size={13} />
                    {share.user.display_name}
                  </span>

                ))}

              {shareInfo.shares.length > 3 && (

                <span className="record-card-share-more">
                  他{shareInfo.shares.length - 3}人
                </span>

              )}

            </div>

          </div>

        )}


        {/* 他者から共有された記録 */}

        {shareInfo?.type === "received" && (

          <div className="record-card-share-info">

            <div className="record-card-share-heading">

              <UserRound size={16} />

              <span>共有元</span>

            </div>

            <div className="record-card-share-owner">

              <strong title={shareInfo.owner.display_name}>
                {shareInfo.owner.display_name}
              </strong>

              <span className="record-card-view-only">

                <Eye size={13} />

                閲覧のみ

              </span>

            </div>

          </div>

        )}

      </div>

    </article>
  );
}