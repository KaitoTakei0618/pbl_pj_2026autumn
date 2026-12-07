"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  Share2,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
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
import RecordShareDialog from "../../../components/records/RecordShareDialog";
import RecordEditDialog from "../../../components/records/RecordEditDialog";
import RecordDeleteDialog from "../../../components/records/RecordDeleteDialog";

import type {
  RecordFilter,
  RecordSort,
} from "../../../components/records/RecordToolbar";

import type {
  RecordCardShareInfo,
} from "../../../components/records/RecordCard";

import {
  getSentRecords,
  getReceivedRecords,
} from "../../../lib/shares";

import { ApiError } from "../../../lib/api";

import type {
  RecordData,
  SentRecordData,
  ReceivedRecordData,
} from "../../../types";


// =========================
// 型定義
// =========================

type SharedTab =
  | "sent"
  | "received";


type ActiveDialog =
  | {
      type: "share";
      record: RecordData;
    }
  | {
      type: "edit";
      record: RecordData;
    }
  | {
      type: "delete";
      record: RecordData;
    }
  | null;


// =========================
// 共通処理
// =========================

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


// =========================
// 共有ページ
// =========================

export default function SharedPage() {

  const {
    user,
    token,
    logout,
  } = useAuth();


  const [activeTab, setActiveTab] =
    useState<SharedTab>("sent");

  const [sentRecords, setSentRecords] =
    useState<SentRecordData[]>([]);

  const [receivedRecords, setReceivedRecords] =
    useState<ReceivedRecordData[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [notice, setNotice] =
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


  // =========================
  // 共有記録一覧の取得
  // =========================

  useEffect(() => {

    if (!token) return;

    const accessToken = token;

    const controller =
      new AbortController();


    async function loadSharedRecords() {

      setLoading(true);
      setError("");

      try {

        const [
          sentData,
          receivedData,
        ] = await Promise.all([

          getSentRecords(
            accessToken,
            controller.signal
          ),

          getReceivedRecords(
            accessToken,
            controller.signal
          ),

        ]);

        if (controller.signal.aborted) return;

        setSentRecords(sentData);
        setReceivedRecords(receivedData);

      } catch (err) {

        if (controller.signal.aborted) return;

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {

          logout();
          return;
        }

        setError(
          "共有記録の取得に失敗しました。"
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }


    void loadSharedRecords();


    return () => {
      controller.abort();
    };

  }, [
    token,
    logout,
    reloadCount,
  ]);


  // =========================
  // 表示対象の記録
  // =========================

  const records =
    activeTab === "sent"
      ? sentRecords
      : receivedRecords;


  // =========================
  // 検索・絞り込み・並べ替え
  // =========================

  const filteredRecords = useMemo(() => {

    const keyword =
      normalizeSearch(search);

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

        const timeA =
          getTimestamp(a.created_at);

        const timeB =
          getTimestamp(b.created_at);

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


  // =========================
  // カードに渡す共有情報
  // =========================

  const shareInfoMap = useMemo(() => {

    const result =
      new Map<number, RecordCardShareInfo>();

    if (activeTab === "sent") {

      for (const record of sentRecords) {

        result.set(record.id, {
          type: "sent",
          shares: record.shares,
        });

      }

    } else {

      for (const record of receivedRecords) {

        result.set(record.id, {
          type: "received",
          owner: record.owner,
        });

      }

    }

    return result;

  }, [
    activeTab,
    sentRecords,
    receivedRecords,
  ]);


  function getShareInfo(
    record: RecordData
  ): RecordCardShareInfo | undefined {

    return shareInfoMap.get(record.id);
  }


  // =========================
  // タブ切り替え
  // =========================

  function handleTabChange(
    tab: SharedTab
  ) {

    if (tab === activeTab) return;

    setActiveTab(tab);

    setSearch("");
    setFilter("all");
    setSort("newest");

    setNotice("");
  }


  // =========================
  // 一覧の再取得
  // =========================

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


  // =========================
  // ダイアログ
  // =========================

  function handleShare(
    record: RecordData
  ) {

    if (
      activeTab !== "sent" ||
      !user ||
      !token
    ) return;

    setNotice("");

    setActiveDialog({
      type: "share",
      record,
    });
  }


  function handleEdit(
    record: RecordData
  ) {

    if (activeTab !== "sent") return;

    setNotice("");

    setActiveDialog({
      type: "edit",
      record,
    });
  }


  function handleDelete(
    record: RecordData
  ) {

    if (activeTab !== "sent") return;

    setNotice("");

    setActiveDialog({
      type: "delete",
      record,
    });
  }


  // 共有ダイアログを閉じた際に
  // 最新の共有状態を取得する
  function handleShareClose() {

    setActiveDialog(null);

    setReloadCount(
      (previous) => previous + 1
    );
  }


  // =========================
  // タイトル変更成功
  // =========================

  function handleEditSuccess(
    updatedRecord: RecordData
  ) {

    setSentRecords((previous) =>

      previous.map((record) =>

        record.id === updatedRecord.id

          ? {
              ...record,
              ...updatedRecord,
            }

          : record

      )

    );

    setActiveDialog(null);

    setNotice(
      "タイトルを変更しました。"
    );
  }


  // =========================
  // 記録削除成功
  // =========================

  function handleDeleteSuccess(
    recordId: number
  ) {

    setSentRecords((previous) =>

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
    <div className="records-page shared-page fade-in">

      {/* ページ見出し */}

      <div className="records-page-heading">

        <div>
          <h1>共有</h1>
          <p>記録の共有と閲覧</p>
        </div>

      </div>


      {/* タブ */}

      <div
        className="shared-tabs"
        role="group"
        aria-label="共有記録の種類"
      >

        <button
          type="button"
          className={`shared-tab ${
            activeTab === "sent"
              ? "active"
              : ""
          }`}
          onClick={() =>
            handleTabChange("sent")
          }
          aria-pressed={activeTab === "sent"}
        >

          <ArrowUpRight size={21} />

          <span>共有中の記録</span>

          {!loading && !error && (

            <span className="shared-tab-count">
              {sentRecords.length}
            </span>

          )}

        </button>


        <button
          type="button"
          className={`shared-tab ${
            activeTab === "received"
              ? "active"
              : ""
          }`}
          onClick={() =>
            handleTabChange("received")
          }
          aria-pressed={activeTab === "received"}
        >

          <ArrowDownLeft size={21} />

          <span>共有された記録</span>

          {!loading && !error && (

            <span className="shared-tab-count">
              {receivedRecords.length}
            </span>

          )}

        </button>

      </div>


      {/* タブの説明 */}

      <div className="shared-tab-description">

        {activeTab === "sent" ? (

          <>

            <Share2 size={18} />

            <p>
              あなたが他のユーザーに共有している記録です。
              共有相手の追加や共有解除ができます。
            </p>

          </>

        ) : (

          <>

            <Users size={18} />

            <p>
              他のユーザーから共有された記録です。
              記録やメモ、添付画像を閲覧できます。
            </p>

          </>

        )}

      </div>


      {/* 成功通知 */}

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


      {/* 一覧表示 */}

      {loading ? (

        <div className="records-state">

          <LoaderCircle
            size={32}
            className="auth-spinner"
          />

          <p>
            共有記録を読み込んでいます...
          </p>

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

          {activeTab === "sent" ? (

            <>

              <Share2
                size={52}
                strokeWidth={1.2}
              />

              <h2>
                共有中の記録はありません
              </h2>

              <p>
                記録一覧から共有相手を追加できます。
              </p>

              <Link
                href="/records"
                className="primary-button"
              >
                記録一覧へ
              </Link>

            </>

          ) : (

            <>

              <Users
                size={52}
                strokeWidth={1.2}
              />

              <h2>
                共有された記録はありません
              </h2>

              <p>
                他のユーザーから記録が共有されると、
                ここに表示されます。
              </p>

            </>

          )}

          <button
            type="button"
            className="auth-secondary-button"
            onClick={handleReload}
          >
            <RefreshCw size={16} />
            一覧を更新
          </button>

        </div>

      ) : (

        <>

          {/* 検索・絞り込み */}

          <RecordToolbar
            search={search}
            filter={filter}
            sort={sort}
            onSearchChange={setSearch}
            onFilterChange={setFilter}
            onSortChange={setSort}
          />


          {/* 件数・更新ボタン */}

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
                aria-label="共有記録一覧を更新"
                title="共有記録一覧を更新"
              >
                <RefreshCw size={18} />
              </button>

            </div>

          </div>


          {/* 記録カード */}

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
              getShareInfo={getShareInfo}
              onEdit={
                activeTab === "sent"
                  ? handleEdit
                  : undefined
              }
              onShare={
                activeTab === "sent" && user
                  ? handleShare
                  : undefined
              }
              onDelete={
                activeTab === "sent"
                  ? handleDelete
                  : undefined
              }
            />

          )}

        </>

      )}


      {/* 共有管理ダイアログ */}

      {token &&
        user &&
        activeDialog?.type === "share" && (

        <RecordShareDialog
          key={activeDialog.record.id}
          record={activeDialog.record}
          token={token}
          currentPublicId={user.public_id}
          onClose={handleShareClose}
          onUnauthorized={handleUnauthorized}
        />

      )}


      {/* タイトル変更ダイアログ */}

      {token &&
        activeDialog?.type === "edit" && (

        <RecordEditDialog
          key={activeDialog.record.id}
          record={activeDialog.record}
          token={token}
          onClose={() => setActiveDialog(null)}
          onSuccess={handleEditSuccess}
          onUnauthorized={handleUnauthorized}
        />

      )}


      {/* 記録削除ダイアログ */}

      {token &&
        activeDialog?.type === "delete" && (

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