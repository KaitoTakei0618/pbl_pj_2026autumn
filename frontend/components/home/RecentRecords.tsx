
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  Clock3,
  ArrowRight,
  Images,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";

import { getRecords } from "../../lib/records";
import { ApiError } from "../../lib/api";

import RecordGrid from "../records/RecordGrid";

import type { RecordData } from "../../types";


const RECENT_RECORD_LIMIT = 4;


export default function RecentRecords() {
  const { token, logout } = useAuth();

  const [records, setRecords] =
    useState<RecordData[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);


  useEffect(() => {
    if (!token) return;

    const accessToken = token;

    let cancelled = false;

    async function loadRecentRecords() {
      setLoading(true);
      setError("");

      try {
        const data = await getRecords(accessToken);

        if (cancelled) return;

        setRecords(
          data.slice(0, RECENT_RECORD_LIMIT)
        );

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
          "最近の記録を取得できませんでした。"
        );

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecentRecords();

    return () => {
      cancelled = true;
    };

  }, [token, reloadCount, logout]);


  return (
    <section className="recent-section">

      <div className="section-heading">

        <h2>
          <Clock3 size={22} />
          最近の記録
        </h2>

        <Link href="/records">
          すべて見る
          <ArrowRight size={16} />
        </Link>

      </div>


      {loading ? (
        <div className="empty-records">

          <LoaderCircle
            size={28}
            className="auth-spinner"
          />

          <p>記録を読み込んでいます...</p>

        </div>

      ) : error ? (
        <div className="empty-records">

          <AlertCircle
            size={32}
            className="records-error-icon"
          />

          <p role="alert">{error}</p>

          <button
            type="button"
            className="auth-secondary-button recent-retry-button"
            onClick={() =>
              setReloadCount((previous) => previous + 1)
            }
          >
            <RefreshCw size={16} />
            再試行
          </button>

        </div>

      ) : records.length === 0 ? (
        <div className="empty-records">

          <Images
            size={42}
            strokeWidth={1.2}
          />

          <p>まだ記録がありません</p>

        </div>

      ) : token && (
        <div className="recent-record-grid">

          <RecordGrid
            records={records}
            token={token}
          />

        </div>
      )}

    </section>
  );
}
