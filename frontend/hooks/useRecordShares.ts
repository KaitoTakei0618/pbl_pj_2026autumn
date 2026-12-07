"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getRecordShares,
  createRecordShare,
  deleteRecordShare,
} from "../lib/shares";

import { getUserByPublicId } from "../lib/users";
import { ApiError } from "../lib/api";

import type {
  RecordShareData,
  UserPublicData,
} from "../types";


interface UseRecordSharesProps {
  recordId: number;
  token: string;
  currentPublicId: string;
  onUnauthorized: () => void;
}


export function useRecordShares({
  recordId,
  token,
  currentPublicId,
  onUnauthorized,
}: UseRecordSharesProps) {

  const [shares, setShares] =
    useState<RecordShareData[]>([]);

  const [publicId, setPublicId] =
    useState("");

  const [searchResult, setSearchResult] =
    useState<UserPublicData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [searching, setSearching] =
    useState(false);

  const [sharing, setSharing] =
    useState(false);

  const [revokingId, setRevokingId] =
    useState<number | null>(null);

  const [listError, setListError] =
    useState("");

  const [error, setError] =
    useState("");

  const [notice, setNotice] =
    useState("");

  const [reloadCount, setReloadCount] =
    useState(0);

  const operationRef = useRef(false);

  const unauthorizedRef =
    useRef(onUnauthorized);


  useEffect(() => {
    unauthorizedRef.current =
      onUnauthorized;
  }, [onUnauthorized]);


  // =========================
  // 共有相手一覧の取得
  // =========================

  useEffect(() => {

    const controller =
      new AbortController();

    async function loadShares() {

      setLoading(true);
      setListError("");
      setShares([]);

      try {

        const data = await getRecordShares(
          recordId,
          token,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setShares(data);

      } catch (err) {

        if (controller.signal.aborted) return;

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          unauthorizedRef.current();
          return;
        }

        setListError(
          "共有相手一覧の取得に失敗しました。"
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }

    void loadShares();

    return () => {
      controller.abort();
    };

  }, [recordId, token, reloadCount]);


  // =========================
  // 公開IDの入力
  // =========================

  function changePublicId(value: string) {

    if (operationRef.current) return;

    setPublicId(value);
    setSearchResult(null);
    setError("");
    setNotice("");
  }


  // =========================
  // ユーザー検索
  // =========================

  async function searchUser() {

    if (
      operationRef.current ||
      loading ||
      listError
    ) return;

    setError("");
    setNotice("");
    setSearchResult(null);

    const normalizedId = publicId
      .trim()
      .toLowerCase();

    if (!/^[0-9a-f]{32}$/.test(normalizedId)) {

      setError(
        "32文字の正しい公開IDを入力してください。"
      );

      return;
    }

    if (
      normalizedId ===
      currentPublicId.toLowerCase()
    ) {

      setError(
        "自分自身に記録を共有することはできません。"
      );

      return;
    }

    operationRef.current = true;
    setSearching(true);

    try {

      const result = await getUserByPublicId(
        normalizedId,
        token
      );

      setSearchResult(result);

    } catch (err) {

      if (err instanceof ApiError) {

        if (err.status === 401) {
          unauthorizedRef.current();
          return;
        }

        if (err.status === 404) {

          setError(
            "該当するユーザーが見つかりませんでした。"
          );

          return;
        }
      }

      setError(
        "ユーザーの検索に失敗しました。"
      );

    } finally {

      operationRef.current = false;
      setSearching(false);

    }
  }


  // =========================
  // 重複共有の判定
  // =========================

  const alreadyShared =
    searchResult !== null &&
    shares.some(
      (share) =>
        share.user.public_id ===
        searchResult.public_id
    );


  // =========================
  // 共有登録
  // =========================

  async function shareRecord(): Promise<boolean> {

    if (
      operationRef.current ||
      loading ||
      listError ||
      !searchResult ||
      alreadyShared
    ) {
      return false;
    }

    if (
      searchResult.public_id ===
      currentPublicId
    ) {
      setError(
        "自分自身には共有できません。"
      );

      return false;
    }

    operationRef.current = true;
    setSharing(true);
    setError("");
    setNotice("");

    try {

      const newShare =
        await createRecordShare(
          recordId,
          {
            public_id: searchResult.public_id,
          },
          token
        );

      setShares((previous) => [
        ...previous,
        newShare,
      ]);

      setNotice(
        `${newShare.user.display_name}さんに記録を共有しました。`
      );

      setPublicId("");
      setSearchResult(null);

      return true;

    } catch (err) {

      if (err instanceof ApiError) {

        if (err.status === 401) {
          unauthorizedRef.current();
          return false;
        }

        if (err.status === 409) {

          setError(
            "既に共有されている可能性があります。一覧を更新してください。"
          );

          return false;
        }

        if (err.status === 404) {

          setError(
            "記録または共有相手が見つかりません。"
          );

          return false;
        }

        if (err.status === 400) {

          setError(
            "このユーザーには共有できません。"
          );

          return false;
        }
      }

      setError(
        "記録の共有に失敗しました。"
      );

      return false;

    } finally {

      operationRef.current = false;
      setSharing(false);

    }
  }


  // =========================
  // 共有解除
  // =========================

  async function revokeShare(
    shareId: number
  ): Promise<boolean> {

    if (
      operationRef.current ||
      loading ||
      listError
    ) {
      return false;
    }

    const target = shares.find(
      (share) => share.id === shareId
    );

    if (!target) return false;

    operationRef.current = true;

    setRevokingId(shareId);
    setError("");
    setNotice("");

    try {

      await deleteRecordShare(
        recordId,
        shareId,
        token
      );

      setShares((previous) =>
        previous.filter(
          (share) => share.id !== shareId
        )
      );

      setNotice(
        `${target.user.display_name}さんとの共有を解除しました。`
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
            "共有情報が見つかりません。一覧を更新してください。"
          );

          return false;
        }
      }

      setError(
        "共有の解除に失敗しました。"
      );

      return false;

    } finally {

      operationRef.current = false;
      setRevokingId(null);

    }
  }


  // =========================
  // 一覧の再取得
  // =========================

  function reload() {

    if (
      operationRef.current ||
      loading
    ) return;

    setLoading(true);
    setError("");
    setNotice("");
    setSearchResult(null);

    setReloadCount(
      (previous) => previous + 1
    );
  }


  function clearError() {
    setError("");
  }


  const busy =
    loading ||
    searching ||
    sharing ||
    revokingId !== null;


  return {
    shares,

    publicId,
    searchResult,
    alreadyShared,

    loading,
    searching,
    sharing,
    revokingId,
    busy,

    error,
    listError,
    notice,

    changePublicId,
    searchUser,
    shareRecord,
    revokeShare,

    reload,
    clearError,
  };
}