"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getMemos,
  createMemo,
  updateMemo,
  deleteMemo,
} from "../lib/memos";

import { ApiError } from "../lib/api";

import type {
  MemoData,
  MemoCreate,
  MemoUpdate,
} from "../types";


interface UseMemosOptions {
  recordId: number;
  token: string;
  onUnauthorized: () => void;
}


export function useMemos({
  recordId,
  token,
  onUnauthorized,
}: UseMemosOptions) {

  const [memos, setMemos] =
    useState<MemoData[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);

  const mutationRef = useRef(false);

  const unauthorizedRef =
    useRef(onUnauthorized);


  // 最新の認証エラー処理を保持
  useEffect(() => {
    unauthorizedRef.current =
      onUnauthorized;
  }, [onUnauthorized]);


  // =========================
  // メモ一覧取得
  // =========================

  useEffect(() => {

    const controller =
      new AbortController();

    async function loadMemos() {

      setLoading(true);
      setError("");
      setMemos([]);

      try {

        const data = await getMemos(
          recordId,
          token,
          undefined,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        setMemos(data);

      } catch (err) {

        if (controller.signal.aborted) {
          return;
        }

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          unauthorizedRef.current();
          return;
        }

        setError(
          "メモの取得に失敗しました。"
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }

    void loadMemos();

    return () => {
      controller.abort();
    };

  }, [
    recordId,
    token,
    reloadCount,
  ]);


  // =========================
  // メモ作成
  // =========================

  const addMemo = useCallback(
    async (
      data: MemoCreate,
    ): Promise<MemoData | null> => {

      if (mutationRef.current) {
        return null;
      }

      mutationRef.current = true;

      setSaving(true);
      setError("");

      try {

        const memo = await createMemo(
          recordId,
          data,
          token,
        );

        setMemos((previous) => [
          ...previous,
          memo,
        ]);

        return memo;

      } catch (err) {

        if (err instanceof ApiError) {

          if (err.status === 401) {
            unauthorizedRef.current();
            return null;
          }

          if (err.status === 409) {
            setError(
              "メモの登録枠が埋まっています。"
            );
            return null;
          }

        }

        setError(
          "メモの作成に失敗しました。"
        );

        return null;

      } finally {

        mutationRef.current = false;
        setSaving(false);

      }
    },
    [recordId, token]
  );


  // =========================
  // メモ更新
  // =========================

  const editMemo = useCallback(
    async (
      memoId: number,
      data: MemoUpdate,
    ): Promise<MemoData | null> => {

      if (mutationRef.current) {
        return null;
      }

      mutationRef.current = true;

      setSaving(true);
      setError("");

      try {

        const updated = await updateMemo(
          memoId,
          data,
          token,
        );

        setMemos((previous) =>
          previous.map((memo) =>
            memo.id === memoId
              ? updated
              : memo
          )
        );

        return updated;

      } catch (err) {

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          unauthorizedRef.current();
          return null;
        }

        setError(
          "メモの更新に失敗しました。"
        );

        return null;

      } finally {

        mutationRef.current = false;
        setSaving(false);

      }
    },
    [token]
  );


  // =========================
  // メモと添付画像の一括削除
  // =========================

  const removeMemo = useCallback(
    async (
      memoId: number,
    ): Promise<boolean> => {

      if (mutationRef.current) {
        return false;
      }

      mutationRef.current = true;

      setSaving(true);
      setError("");

      try {

        // バックエンド側でメモと
        // 関連する添付画像を一括削除
        await deleteMemo(
          memoId,
          token,
        );

        // 削除されたメモを一覧から除外
        setMemos((previous) =>
          previous.filter(
            (memo) => memo.id !== memoId
          )
        );

        return true;

      } catch (err) {

        if (err instanceof ApiError) {

          if (err.status === 401) {
            unauthorizedRef.current();
            return false;
          }

          if (err.status === 404) {
            setError(
              "メモが見つからないか、削除する権限がありません。"
            );
            return false;
          }

        }

        setError(
          "メモの削除に失敗しました。"
        );

        return false;

      } finally {

        mutationRef.current = false;
        setSaving(false);

      }
    },
    [token]
  );


  // =========================
  // その他の操作
  // =========================

  const reload = useCallback(() => {

    if (mutationRef.current) {
      return;
    }

    setReloadCount(
      (previous) => previous + 1
    );

  }, []);


  const clearError = useCallback(() => {
    setError("");
  }, []);


  return {
    memos,
    loading,
    saving,
    error,

    addMemo,
    editMemo,
    removeMemo,

    reload,
    clearError,
  };

}