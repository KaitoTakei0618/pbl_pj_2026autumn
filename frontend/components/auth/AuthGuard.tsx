
"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

import { useRouter } from "next/navigation";

import { useAuth } from "../../contexts/AuthContext";
import AuthLoading from "./AuthLoading";

interface AuthGuardProps {
  children: ReactNode;
  mode: "protected" | "guest";
}

export default function AuthGuard({
  children,
  mode,
}: AuthGuardProps) {
  const router = useRouter();

  const {
    isLoading,
    isAuthenticated,
    authError,
    logout,
  } = useAuth();

  const shouldRedirect =
    !isLoading &&
    !authError &&
    (
      (mode === "protected" && !isAuthenticated) ||
      (mode === "guest" && isAuthenticated)
    );

  useEffect(() => {
    if (!shouldRedirect) return;

    if (mode === "protected") {
      router.replace("/login");
    } else {
      router.replace("/");
    }
  }, [shouldRedirect, mode, router]);

  // 認証状態の確認中
  if (isLoading) {
    return <AuthLoading />;
  }

  // 通信障害などによる認証確認エラー
  if (authError) {
    return (
      <div className="auth-loading-screen">
        <p className="auth-loading-brand">
          オモマヂ
        </p>

        <p role="alert">
          {authError}
        </p>

        <button
          className="primary-button"
          onClick={() => window.location.reload()}
        >
          再試行
        </button>

        <button
          className="auth-secondary-button"
          onClick={() => {
            logout();
            router.replace("/login");
          }}
        >
          ログイン画面へ
        </button>
      </div>
    );
  }

  // リダイレクト中は元の画面を表示しない
  if (shouldRedirect) {
    return <AuthLoading />;
  }

  return <>{children}</>;
}
