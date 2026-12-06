
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, LoaderCircle } from "lucide-react";

import PasswordInput from "../../../components/auth/PasswordInput";
import { registerUser } from "../../../lib/auth";
import { ApiError } from "../../../lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    const normalizedName = displayName.trim();
    const normalizedEmail = email.trim();

    // 入力値の検証
    if (
      normalizedName.length < 1 ||
      normalizedName.length > 50
    ) {
      setError(
        "ユーザー名は1〜50文字で入力してください。"
      );
      return;
    }

    if (
      password.length < 8 ||
      password.length > 128
    ) {
      setError(
        "パスワードは8〜128文字で入力してください。"
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        "パスワードが一致していません。"
      );
      return;
    }

    setLoading(true);

    try {
      await registerUser({
        display_name: normalizedName,
        email: normalizedEmail,
        password: password,
      });

      // 登録成功後、ログイン画面へ移動
      router.replace("/login?registered=true");

    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError(
            "このメールアドレスは既に登録されているか、登録情報が競合しています。"
          );
        } else if (err.status === 422) {
          setError(
            "入力内容を確認してください。"
          );
        } else {
          setError(
            "アカウント登録に失敗しました。"
          );
        }
      } else {
        setError(
          "サーバーとの通信に失敗しました。"
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">

      <h1 className="auth-title">
        アカウント登録
      </h1>

      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >

        {/* ユーザー名 */}
        <div className="auth-field">
          <label htmlFor="display-name">
            ユーザー名
          </label>

          <input
            id="display-name"
            className="auth-input"
            type="text"
            value={displayName}
            onChange={(e) =>
              setDisplayName(e.target.value)
            }
            autoComplete="nickname"
            maxLength={50}
            disabled={loading}
            required
          />
        </div>

        {/* メールアドレス */}
        <div className="auth-field">
          <label htmlFor="email">
            メールアドレス
          </label>

          <input
            id="email"
            className="auth-input"
            type="email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            autoComplete="email"
            placeholder="example@email.com"
            disabled={loading}
            required
          />
        </div>

        {/* パスワード */}
        <PasswordInput
          id="password"
          label="パスワード"
          value={password}
          onChange={setPassword}
          minLength={8}
          maxLength={128}
          disabled={loading}
        />

        <p className="auth-field-hint">
          8文字以上で入力してください。
        </p>

        {/* パスワード確認 */}
        <PasswordInput
          id="confirm-password"
          label="パスワード（確認）"
          value={confirmPassword}
          onChange={setConfirmPassword}
          maxLength={128}
          disabled={loading}
        />

        {/* エラーメッセージ */}
        {error && (
          <div
            className="auth-error"
            role="alert"
          >
            <AlertCircle
              size={18}
              strokeWidth={1.5}
            />

            <span>{error}</span>
          </div>
        )}

        {/* 登録ボタン */}
        <button
          type="submit"
          className="primary-button auth-submit"
          disabled={loading}
        >
          {loading ? (
            <>
              <LoaderCircle
                size={18}
                className="auth-spinner"
              />
              登録中...
            </>
          ) : (
            "アカウントを登録"
          )}
        </button>

      </form>

      <div className="auth-footer">
        <p>
          既にアカウントをお持ちの方
        </p>

        <Link
          href="/login"
          className="auth-secondary-button"
        >
          ログイン
        </Link>
      </div>

    </div>
  );
}
