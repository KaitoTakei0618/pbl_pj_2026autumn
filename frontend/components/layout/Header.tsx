
"use client";

import {
  useState,
  useEffect,
  useRef,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  CircleUserRound,
  ChevronDown,
  Copy,
  Check,
  Settings,
  LogOut,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";

export default function Header() {
  const router = useRouter();

  const { user, logout } = useAuth();

  const [menuOpen, setMenuOpen] =
    useState(false);

  const [copied, setCopied] =
    useState(false);

  const [copyError, setCopyError] =
    useState(false);

  const menuRef =
    useRef<HTMLDivElement>(null);

  const buttonRef =
    useRef<HTMLButtonElement>(null);

  // メニュー外のクリックで閉じる
  useEffect(() => {
    function handleOutsideClick(
      event: MouseEvent
    ) {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node
        )
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    }

    if (!menuOpen) return;

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [menuOpen]);

  // コピー完了表示を元に戻す
  useEffect(() => {
    if (!copied) return;

    const timer = window.setTimeout(() => {
      setCopied(false);
    }, 2000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [copied]);

  async function handleCopyId() {
    if (!user) return;

    setCopyError(false);

    try {
      await navigator.clipboard.writeText(
        user.public_id
      );

      setCopied(true);

    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  function handleLogout() {
    setMenuOpen(false);

    logout();

    router.replace("/login");
  }

  if (!user) return null;

  return (
    <header className="app-header">

      <div
        className="account-menu-wrapper"
        ref={menuRef}
      >

        <button
          ref={buttonRef}
          type="button"
          className="header-account"
          onClick={() => {
            setMenuOpen(!menuOpen);
            setCopyError(false);
          }}
          aria-expanded={menuOpen}
          aria-controls="account-menu"
        >

          <CircleUserRound
            size={30}
            strokeWidth={1.5}
          />

          <span>{user.display_name}</span>

          <ChevronDown
            size={16}
            className={
              menuOpen
                ? "account-chevron open"
                : "account-chevron"
            }
          />

        </button>

        {menuOpen && (
          <div
            id="account-menu"
            className="account-dropdown"
          >

            <div className="account-profile">

              <CircleUserRound
                size={42}
                strokeWidth={1.3}
              />

              <div className="account-profile-text">

                <p className="account-name">
                  {user.display_name}
                </p>

                <p className="account-email">
                  {user.email}
                </p>

              </div>

            </div>

            <div className="account-divider" />

            <div className="account-id-section">

              <p className="account-id-label">
                ユーザーID
              </p>

              <div className="account-id-box">

                <code>
                  {user.public_id}
                </code>

                <button
                  type="button"
                  className="account-copy-button"
                  onClick={handleCopyId}
                  aria-label="ユーザーIDをコピー"
                  title="ユーザーIDをコピー"
                >
                  {copied ? (
                    <Check size={17} />
                  ) : (
                    <Copy size={17} />
                  )}
                </button>

              </div>

              <span
                className="account-copy-status"
                role="status"
              >
                {copied
                  ? "コピーしました"
                  : copyError
                    ? "コピーできませんでした"
                    : ""}
              </span>

            </div>

            <div className="account-divider" />

            <Link
              href="/settings"
              className="account-menu-item"
              onClick={() => setMenuOpen(false)}
            >
              <Settings
                size={18}
                strokeWidth={1.5}
              />
              アカウント設定
            </Link>

            <button
              type="button"
              className="account-menu-item account-logout"
              onClick={handleLogout}
            >
              <LogOut
                size={18}
                strokeWidth={1.5}
              />
              ログアウト
            </button>

          </div>
        )}

      </div>

    </header>
  );
}
