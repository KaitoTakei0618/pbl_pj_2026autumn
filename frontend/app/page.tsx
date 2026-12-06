
"use client";

import { useState } from "react";

import { apiRequest } from "../lib/api";
import type { DbCheckResponse } from "../types";

export default function Home() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const checkConnection = async () => {
    setLoading(true);

    try {
      const data =
        await apiRequest<DbCheckResponse>(
          "/db-check",
        );

      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(
        error instanceof Error
          ? error.message
          : "Unknown error",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ padding: "40px" }}>
      <h1 style={{
        fontSize: "32px",
        fontWeight: "bold",
      }}>
        OMOMAJI
      </h1>

      <p>思い出と、もっと間近に。</p>

      <h2 style={{ marginTop: "30px" }}>
        バックエンド通信テスト
      </h2>

      <button
        onClick={checkConnection}
        disabled={loading}
        style={{
          marginTop: "16px",
          padding: "12px 24px",
          backgroundColor: "#2563eb",
          color: "white",
          borderRadius: "8px",
          cursor: "pointer",
        }}
      >
        {loading ? "通信中..." : "接続確認"}
      </button>

      <pre style={{
        marginTop: "24px",
        whiteSpace: "pre-wrap",
      }}>
        {result}
      </pre>
    </main>
  );

}
