"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  Plus,
  Images,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  SearchX,
  CheckCircle2,
  X,
} from "lucide-react";

import { useAuth } from "../../../contexts/AuthContext";

import RecordGrid from "../../../components/records/RecordGrid";
import RecordToolbar from "../../../components/records/RecordToolbar";
import RecordEditDialog from "../../../components/records/RecordEditDialog";
import RecordDeleteDialog from "../../../components/records/RecordDeleteDialog";
import RecordShareDialog from "../../../components/records/RecordShareDialog";

import type {
  RecordFilter,
  RecordSort,
} from "../../../components/records/RecordToolbar";

import { getRecords } from "../../../lib/records";
import { ApiError } from "../../../lib/api";

import type {
  RecordData,
} from "../../../types";


function getTimestamp(value: string): number {
  const normalizedValue =
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value}Z`;

  const timestamp = Date.parse(normalizedValue);

  return Number.isNaN(timestamp)
    ? 0
    : timestamp;
}


function normalizeSearch(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .trim();
}


// 開いているダイアログの種類と対象記録
type ActiveDialog =
  | {
      type: "edit";
      record: RecordData;
    }
  | {
      type: "share";
      record: RecordData;
    }
  | {
      type: "delete";
      record: RecordData;
    }
  | null;


export default function RecordsPage() {
  const {
    user,
    token,
    logout,
  } = useAuth();

  const [records, setRecords] =
    useState<RecordData[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);

  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState<RecordFilter>("all");

  const [sort, setSort] =
    useState<RecordSort>("newest");

  const [activeDialog, setActiveDialog] =
    useState<ActiveDialog>(null);

  const [notice, setNotice] =
    useState("");


  // 記録一覧の取得
  useEffect(() => {
    if (!token) return;

    const accessToken = token;

    let cancelled = false;

    async function loadRecords() {
      setLoading(true);
      setError("");

      try {
        const data = await getRecords(
          accessToken
        );

        if (cancelled) return;

        setRecords(data);

      } catch (err) {
        if (cancelled) return;

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          logout();
          return;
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

    void loadRecords();

    return () => {
      cancelled = true;
    };

  }, [token, reloadCount, logout]);


  // 検索・絞り込み・並べ替え
  const filteredRecords = useMemo(() => {

    const keyword = normalizeSearch(search);

    return records
      .filter((record) => {

        const matchesSearch =
          normalizeSearch(record.title)
            .includes(keyword);

        const matchesType =
          filter === "all" ||
          record.file_type === filter;

        return matchesSearch && matchesType;

      })
      .sort((a, b) => {

        const timeA = getTimestamp(
          a.created_at
        );

        const timeB = getTimestamp(
          b.created_at
        );

        if (sort === "newest") {
          return timeB - timeA || b.id - a.id;
        }

        return timeA - timeB || a.id - b.id;

      });

  }, [
    records,
    search,
    filter,
    sort,
  ]);


  function handleReload() {
    setNotice("");

    setReloadCount(
      (previous) => previous + 1
    );
  }


  function handleClearFilters() {
    setSearch("");
    setFilter("all");
  }


  function handleEdit(record: RecordData) {
    setNotice("");

    setActiveDialog({
      type: "edit",
      record,
    });
  }


  // 共有ダイアログを開く
  function handleShare(record: RecordData) {
    if (!user || !token) return;

    setNotice("");

    setActiveDialog({
      type: "share",
      record,
    });
  }


  function handleDelete(record: RecordData) {
    setNotice("");

    setActiveDialog({
      type: "delete",
      record,
    });
  }


  // タイトル変更成功
  function handleEditSuccess(
    updatedRecord: RecordData
  ) {
    setRecords((previous) =>
      previous.map((record) =>
        record.id === updatedRecord.id
          ? updatedRecord
          : record
      )
    );

    setActiveDialog(null);

    setNotice(
      "タイトルを変更しました。"
    );
  }


  // 削除成功
  function handleDeleteSuccess(
    recordId: number
  ) {
    setRecords((previous) =>
      previous.filter(
        (record) => record.id !== recordId
      )
    );

    setActiveDialog(null);

    setNotice(
      "記録を削除しました。"
    );
  }


  function handleUnauthorized() {
    setActiveDialog(null);
    logout();
  }


  const hasFilters =
    search.trim() !== "" ||
    filter !== "all";


  return (
    <div className="records-page fade-in">

      <div className="records-page-heading">

        <div>
          <h1>記録一覧</h1>
          <p>保存した写真やPDF</p>
        </div>

        <Link
          href="/upload"
          className="primary-button"
        >
          <Plus size={19} />
          新規追加
        </Link>

      </div>


      {notice && (
        <div
          className="records-notice"
          role="status"
        >

          <CheckCircle2 size={20} />

          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="通知を閉じる"
          >
            <X size={18} />
          </button>

        </div>
      )}


      {loading ? (
        <div className="records-state">

          <LoaderCircle
            size={32}
            className="auth-spinner"
          />

          <p>記録を読み込んでいます...</p>

        </div>

      ) : error ? (
        <div className="records-state">

          <AlertCircle
            size={36}
            className="records-error-icon"
          />

          <p role="alert">{error}</p>

          <button
            type="button"
            className="auth-secondary-button"
            onClick={handleReload}
          >
            <RefreshCw size={16} />
            再試行
          </button>

        </div>

      ) : records.length === 0 ? (
        <div className="records-state">

          <Images
            size={52}
            strokeWidth={1.2}
          />

          <h2>まだ記録がありません</h2>

          <p>
            写真やPDFを追加してみましょう。
          </p>

          <Link
            href="/upload"
            className="primary-button"
          >
            <Plus size={18} />
            記録を追加
          </Link>

        </div>

      ) : (
        <>

          <RecordToolbar
            search={search}
            filter={filter}
            sort={sort}
            onSearchChange={setSearch}
            onFilterChange={setFilter}
            onSortChange={setSort}
          />

          <div className="records-list-info">

            <span aria-live="polite">
              {filteredRecords.length}件の記録

              {hasFilters && (
                <span>
                  {" "}
                  （全{records.length}件）
                </span>
              )}
            </span>

            <div className="records-list-actions">

              {hasFilters && (
                <button
                  type="button"
                  className="records-clear-filters"
                  onClick={handleClearFilters}
                >
                  条件をクリア
                </button>
              )}

              <button
                type="button"
                className="records-refresh-button"
                onClick={handleReload}
                aria-label="記録一覧を更新"
                title="記録一覧を更新"
              >
                <RefreshCw size={18} />
              </button>

            </div>

          </div>


          {filteredRecords.length === 0 ? (
            <div className="records-state">

              <SearchX
                size={48}
                strokeWidth={1.2}
              />

              <h2>
                該当する記録がありません
              </h2>

              <p>
                検索条件を変更してください。
              </p>

              <button
                type="button"
                className="auth-secondary-button"
                onClick={handleClearFilters}
              >
                検索条件をクリア
              </button>

            </div>

          ) : token && (
            <RecordGrid
              records={filteredRecords}
              token={token}
              onEdit={handleEdit}
              onShare={user ? handleShare : undefined}
              onDelete={handleDelete}
            />
          )}

        </>
      )}


      {token && activeDialog?.type === "edit" && (
        <RecordEditDialog
          key={activeDialog.record.id}
          record={activeDialog.record}
          token={token}
          onClose={() => setActiveDialog(null)}
          onSuccess={handleEditSuccess}
          onUnauthorized={handleUnauthorized}
        />
      )}


      {token && user && activeDialog?.type === "share" && (
        <RecordShareDialog
          key={activeDialog.record.id}
          record={activeDialog.record}
          token={token}
          currentPublicId={user.public_id}
          onClose={() => setActiveDialog(null)}
          onUnauthorized={handleUnauthorized}
        />
      )}


      {token && activeDialog?.type === "delete" && (
        <RecordDeleteDialog
          key={activeDialog.record.id}
          record={activeDialog.record}
          token={token}
          onClose={() => setActiveDialog(null)}
          onSuccess={handleDeleteSuccess}
          onUnauthorized={handleUnauthorized}
        />
      )}

    </div>
  );
}