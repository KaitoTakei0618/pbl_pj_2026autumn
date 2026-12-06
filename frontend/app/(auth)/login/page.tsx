
"use client";

import { useState, useEffect } from "react";
import type { FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import PasswordInput from "../../../components/auth/PasswordInput";

import { useAuth } from "../../../contexts/AuthContext";
import { ApiError } from "../../../lib/api";

export default function LoginPage() {
  const router = useRouter();

  const { login, isLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] =
    useState(false);

  // 登録画面から遷移したかを確認
  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    setRegistered(
      params.get("registered") === "true"
    );
  }, []);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading || isLoading) return;

    setError("");
    setRegistered(false);
    setLoading(true);

    try {
      // AuthContextでログイン処理を実行
      await login(
        email.trim(),
        password
      );

      // ホーム画面へ遷移
      router.replace("/");

    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError(
            "メールアドレスまたはパスワードが正しくありません。"
          );
        } else if (err.status === 422) {
          setError(
            "入力内容を確認してください。"
          );
        } else {
          setError(
            "ログインに失敗しました。"
          );
        }
      } else {
        setError(
          "通信または認証情報の保存に失敗しました。"
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">

      <h1 className="auth-title">
        ログイン
      </h1>

      {registered && (
        <div
          className="auth-success"
          role="status"
        >
          <CheckCircle2
            size={19}
            strokeWidth={1.5}
          />

          <span>
            アカウントの登録が完了しました。
            ログインしてください。
          </span>
        </div>
      )}

      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >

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
            autoComplete="username"
            placeholder="example@email.com"
            disabled={loading || isLoading}
            required
          />
        </div>

        <PasswordInput
          id="password"
          label="パスワード"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          disabled={loading || isLoading}
        />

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

        <button
          type="submit"
          className="primary-button auth-submit"
          disabled={loading || isLoading}
        >
          {loading ? (
            <>
              <LoaderCircle
                size={18}
                className="auth-spinner"
              />
              ログイン中...
            </>
          ) : (
            "ログイン"
          )}
        </button>

      </form>

      <div className="auth-footer">
        <p>
          アカウントをお持ちでない方
        </p>

        <Link
          href="/register"
          className="auth-secondary-button"
        >
          アカウントを新規登録
        </Link>
      </div>

    </div>
  );
}
