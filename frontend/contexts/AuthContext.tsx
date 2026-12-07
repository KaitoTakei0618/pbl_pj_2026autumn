"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";

import type { ReactNode } from "react";
import type { User } from "../types";

import {
  loginUser,
  getCurrentUser,
} from "../lib/auth";

import {
  saveToken,
  getToken,
  removeToken,
} from "../lib/token";

import { ApiError } from "../lib/api";


interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authError: string | null;

  login: (
    email: string,
    password: string
  ) => Promise<void>;

  logout: () => void;

  updateUser: (
    updatedUser: User
  ) => void;
}


// 認証情報を共有するContext
const AuthContext =
  createContext<AuthContextType | undefined>(
    undefined
  );


// 認証状態を管理するProvider
export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {

  const [user, setUser] =
    useState<User | null>(null);

  const [token, setToken] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [authError, setAuthError] =
    useState<string | null>(null);


  // ページ再読み込み時の認証状態の復元
  useEffect(() => {

    let cancelled = false;

    async function restoreAuth() {

      try {

        const savedToken = getToken();

        if (!savedToken) return;

        const currentUser =
          await getCurrentUser(savedToken);

        if (cancelled) return;

        setToken(savedToken);
        setUser(currentUser);

      } catch (err) {

        if (cancelled) return;

        setUser(null);
        setToken(null);

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {

          removeToken();

        } else {

          setAuthError(
            "認証状態を確認できませんでした。"
          );
        }

      } finally {

        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void restoreAuth();

    return () => {
      cancelled = true;
    };

  }, []);


  // ログイン処理
  const login = useCallback(
    async (
      email: string,
      password: string
    ): Promise<void> => {

      const response =
        await loginUser(email, password);

      const accessToken =
        response.access_token;

      const currentUser =
        await getCurrentUser(accessToken);

      saveToken(accessToken);

      setToken(accessToken);
      setUser(currentUser);
      setAuthError(null);

    },
    []
  );


  // ログアウト処理
  const logout = useCallback((): void => {

    removeToken();

    setToken(null);
    setUser(null);
    setAuthError(null);

  }, []);


  // ユーザー情報の更新
  const updateUser = useCallback(
    (updatedUser: User): void => {

      setUser((currentUser) => {

        if (
          currentUser === null ||
          currentUser.public_id !==
            updatedUser.public_id
        ) {
          return currentUser;
        }

        return updatedUser;
      });

    },
    []
  );


  // Contextに渡すオブジェクトを安定化
  const contextValue =
    useMemo<AuthContextType>(
      () => ({
        user,
        token,
        isLoading,
        isAuthenticated:
          user !== null && token !== null,
        authError,
        login,
        logout,
        updateUser,
      }),
      [
        user,
        token,
        isLoading,
        authError,
        login,
        logout,
        updateUser,
      ]
    );


  return (
    <AuthContext.Provider
      value={contextValue}
    >
      {children}
    </AuthContext.Provider>
  );
}


// 各コンポーネントから認証情報を取得
export function useAuth(): AuthContextType {

  const context = useContext(AuthContext);

  if (context === undefined) {

    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
}