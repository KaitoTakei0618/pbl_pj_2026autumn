"use client";

import {
  useState,
  useRef,
} from "react";

import type {
  FormEvent,
  ChangeEvent,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  UserRound,
  Camera,
  Trash2,
  Copy,
  Check,
  LockKeyhole,
  Eye,
  EyeOff,
  LogOut,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Save,
} from "lucide-react";

import {
  useAuth,
} from "../../../contexts/AuthContext";

import UserAvatar from "../../../components/account/UserAvatar";

import {
  updateCurrentUser,
  updatePassword,
  uploadAvatar,
  deleteAvatar,
} from "../../../lib/auth";

import {
  ApiError,
} from "../../../lib/api";


// =========================
// 定数
// =========================

const MAX_AVATAR_SIZE =
  20 * 1000 * 1000;

const AVATAR_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.heic,.heif";


type Operation =
  | "profile"
  | "avatar-upload"
  | "avatar-delete"
  | "password"
  | null;


type Feedback = {
  type: "success" | "error";
  message: string;
} | null;


// =========================
// 登録日時の整形
// =========================

function formatDate(value: string): string {

  const normalized =
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
      ? value
      : `${value}Z`;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return "不明";
  }

  return new Intl.DateTimeFormat(
    "ja-JP",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  ).format(date);
}


// =========================
// パスワード入力欄
// =========================

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  autoComplete: string;
  disabled: boolean;
  onChange: (value: string) => void;
}


function PasswordField({
  id,
  label,
  value,
  autoComplete,
  disabled,
  onChange,
}: PasswordFieldProps) {

  const [visible, setVisible] =
    useState(false);

  return (
    <div className="settings-field">

      <label htmlFor={id}>
        {label}
      </label>

      <div className="settings-password-input">

        <input
          id={id}
          type={
            visible ? "text" : "password"
          }
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          autoComplete={autoComplete}
          maxLength={128}
          required
          disabled={disabled}
        />

        <button
          type="button"
          className="settings-password-toggle"
          onClick={() =>
            setVisible(!visible)
          }
          aria-label={
            visible
              ? `${label}を非表示`
              : `${label}を表示`
          }
          aria-pressed={visible}
          disabled={disabled}
        >

          {visible ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}

        </button>

      </div>

    </div>
  );
}


// =========================
// アカウント設定ページ
// =========================

export default function SettingsPage() {

  const router = useRouter();

  const {
    user,
    token,
    logout,
    updateUser,
  } = useAuth();


  const [displayName, setDisplayName] =
    useState<string | null>(null);

  const [
    currentPassword,
    setCurrentPassword,
  ] = useState("");

  const [
    newPassword,
    setNewPassword,
  ] = useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [operation, setOperation] =
    useState<Operation>(null);

  const [
    profileFeedback,
    setProfileFeedback,
  ] = useState<Feedback>(null);

  const [
    passwordFeedback,
    setPasswordFeedback,
  ] = useState<Feedback>(null);

  const [copied, setCopied] =
    useState(false);

  const [
    avatarDeleteOpen,
    setAvatarDeleteOpen,
  ] = useState(false);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const operationRef =
    useRef(false);


  const busy = operation !== null;

  const nameValue =
    displayName ??
    user?.display_name ??
    "";


  // =========================
  // 操作状態の管理
  // =========================

  function beginOperation(
    nextOperation: Exclude<Operation, null>
  ): boolean {

    if (operationRef.current) {
      return false;
    }

    operationRef.current = true;

    setOperation(nextOperation);

    return true;
  }


  function endOperation() {

    operationRef.current = false;

    setOperation(null);
  }


  // =========================
  // ログアウト
  // =========================

  function handleLogout() {

    logout();

    router.replace("/login");
  }


  // =========================
  // 認証エラー
  // =========================

  function handleUnauthorized(
    error: unknown
  ): boolean {

    if (
      error instanceof ApiError &&
      error.status === 401
    ) {

      handleLogout();

      return true;
    }

    return false;
  }


  // =========================
  // 表示名変更
  // =========================

  async function handleProfileSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (!user || !token || busy) {
      return;
    }

    setProfileFeedback(null);

    const normalizedName =
      nameValue.trim();

    if (
      normalizedName.length < 1 ||
      normalizedName.length > 50
    ) {

      setProfileFeedback({
        type: "error",
        message:
          "表示名は1文字以上50文字以内で入力してください。",
      });

      return;
    }

    if (
      normalizedName === user.display_name
    ) {
      return;
    }

    if (!beginOperation("profile")) {
      return;
    }

    try {

      const updatedUser =
        await updateCurrentUser(
          {
            display_name: normalizedName,
          },
          token
        );

      updateUser(updatedUser);

      setDisplayName(null);

      setProfileFeedback({
        type: "success",
        message: "表示名を変更しました。",
      });

    } catch (error) {

      if (handleUnauthorized(error)) {
        return;
      }

      setProfileFeedback({
        type: "error",
        message:
          "表示名の変更に失敗しました。",
      });

    } finally {

      endOperation();
    }
  }


  // =========================
  // アイコン画像アップロード
  // =========================

  async function handleAvatarChange(
    event: ChangeEvent<HTMLInputElement>
  ) {

    const file =
      event.target.files?.[0];

    event.target.value = "";

    if (!file || !token || busy) {
      return;
    }

    setProfileFeedback(null);

    if (
      !/\.(jpe?g|png|webp|heic|heif)$/i.test(
        file.name
      )
    ) {

      setProfileFeedback({
        type: "error",
        message:
          "対応していない画像形式です。",
      });

      return;
    }

    if (file.size === 0) {

      setProfileFeedback({
        type: "error",
        message:
          "空のファイルは使用できません。",
      });

      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {

      setProfileFeedback({
        type: "error",
        message:
          "画像は20MB以内にしてください。",
      });

      return;
    }

    if (!beginOperation("avatar-upload")) {
      return;
    }

    try {

      const updatedUser =
        await uploadAvatar(
          file,
          token
        );

      updateUser(updatedUser);

      setProfileFeedback({
        type: "success",
        message:
          "プロフィール画像を変更しました。",
      });

    } catch (error) {

      if (handleUnauthorized(error)) {
        return;
      }

      let message =
        "プロフィール画像の変更に失敗しました。";

      if (error instanceof ApiError) {

        if (error.status === 400) {

          message =
            "画像形式や解像度を確認してください。";

        } else if (error.status === 413) {

          message =
            "画像は20MB以内にしてください。";
        }
      }

      setProfileFeedback({
        type: "error",
        message,
      });

    } finally {

      endOperation();
    }
  }


  // =========================
  // アイコン画像削除
  // =========================

  async function handleAvatarDelete() {

    if (
      !user?.avatar_path ||
      !token ||
      busy
    ) {
      return;
    }

    setProfileFeedback(null);

    if (!beginOperation("avatar-delete")) {
      return;
    }

    try {

      const updatedUser =
        await deleteAvatar(token);

      updateUser(updatedUser);

      setAvatarDeleteOpen(false);

      setProfileFeedback({
        type: "success",
        message:
          "プロフィール画像を削除しました。",
      });

    } catch (error) {

      if (handleUnauthorized(error)) {
        return;
      }

      setAvatarDeleteOpen(false);

      setProfileFeedback({
        type: "error",
        message:
          "プロフィール画像の削除に失敗しました。",
      });

    } finally {

      endOperation();
    }
  }


  // =========================
  // 公開IDコピー
  // =========================

  async function handleCopyId() {

    if (!user) return;

    try {

      await navigator.clipboard.writeText(
        user.public_id
      );

      setCopied(true);

    } catch {

      setCopied(false);

      setProfileFeedback({
        type: "error",
        message:
          "公開IDをコピーできませんでした。",
      });
    }
  }


  // =========================
  // パスワード変更
  // =========================

  async function handlePasswordSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (!token || busy) {
      return;
    }

    setPasswordFeedback(null);

    if (
      currentPassword.length < 8 ||
      currentPassword.length > 128
    ) {

      setPasswordFeedback({
        type: "error",
        message:
          "現在のパスワードを正しく入力してください。",
      });

      return;
    }

    if (
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {

      setPasswordFeedback({
        type: "error",
        message:
          "新しいパスワードは8文字以上128文字以内で入力してください。",
      });

      return;
    }

    if (
      newPassword !== confirmPassword
    ) {

      setPasswordFeedback({
        type: "error",
        message:
          "確認用パスワードが一致していません。",
      });

      return;
    }

    if (
      currentPassword === newPassword
    ) {

      setPasswordFeedback({
        type: "error",
        message:
          "現在とは異なるパスワードを設定してください。",
      });

      return;
    }

    if (!beginOperation("password")) {
      return;
    }

    try {

      await updatePassword(
        {
          current_password:
            currentPassword,

          new_password:
            newPassword,
        },
        token
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      window.alert(
        "パスワードを変更しました。新しいパスワードで再ログインしてください。"
      );

      handleLogout();

    } catch (error) {

      if (handleUnauthorized(error)) {
        return;
      }

      let message =
        "パスワードの変更に失敗しました。";

      if (
        error instanceof ApiError &&
        error.status === 400
      ) {

        message =
          "現在のパスワードが正しいか確認してください。";
      }

      setPasswordFeedback({
        type: "error",
        message,
      });

    } finally {

      endOperation();
    }
  }


  if (!user || !token) {
    return null;
  }


  return (
    <div className="settings-page fade-in">

      {/* ページ見出し */}

      <div className="settings-page-heading">

        <h1>アカウント設定</h1>

        <p>
          アカウント情報の確認と変更
        </p>

      </div>


      {/* プロフィール */}

      <section className="settings-card">

        <div className="settings-card-heading">

          <UserRound
            size={22}
            strokeWidth={1.5}
          />

          <h2>プロフィール</h2>

        </div>

        <div className="settings-avatar-section">

          <UserAvatar size={100} />

          <div className="settings-avatar-content">

            <h3>プロフィール画像</h3>

            <p>
              JPG・PNG・WebP・HEIC・HEIF
            </p>

            <p>
              最大20MB・中央を正方形に切り抜いて表示
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept={AVATAR_ACCEPT}
              onChange={handleAvatarChange}
              hidden
              disabled={busy}
            />

            <div className="settings-avatar-actions">

              <button
                type="button"
                className="settings-button settings-primary"
                onClick={() =>
                  fileInputRef.current?.click()
                }
                disabled={busy}
              >

                {operation === "avatar-upload" ? (

                  <LoaderCircle
                    size={17}
                    className="settings-spinner"
                  />

                ) : (

                  <Camera size={17} />

                )}

                {operation === "avatar-upload"
                  ? "変更中..."
                  : user.avatar_path
                    ? "画像を変更"
                    : "画像を設定"}

              </button>

              {user.avatar_path && (

                <button
                  type="button"
                  className="settings-button settings-outline-danger"
                  onClick={() => {
                    setProfileFeedback(null);
                    setAvatarDeleteOpen(true);
                  }}
                  disabled={busy}
                >

                  <Trash2 size={17} />

                  削除

                </button>

              )}

            </div>

          </div>

        </div>


        {/* アイコン削除確認 */}

        {avatarDeleteOpen && (

          <div className="settings-delete-confirm">

            <strong>
              プロフィール画像を削除しますか？
            </strong>

            <p>
              現在の画像は削除され、
              デフォルトアイコンに戻ります。
            </p>

            <div className="settings-form-actions">

              <button
                type="button"
                className="settings-button settings-secondary"
                onClick={() =>
                  setAvatarDeleteOpen(false)
                }
                disabled={busy}
              >
                キャンセル
              </button>

              <button
                type="button"
                className="settings-button settings-danger"
                onClick={handleAvatarDelete}
                disabled={busy}
              >

                {operation === "avatar-delete" && (

                  <LoaderCircle
                    size={17}
                    className="settings-spinner"
                  />

                )}

                削除する

              </button>

            </div>

          </div>

        )}


        {/* アカウント情報 */}

        <form
          className="settings-form"
          onSubmit={handleProfileSubmit}
        >

          <div className="settings-field">

            <label htmlFor="display-name">
              表示名
            </label>

            <input
              id="display-name"
              type="text"
              value={nameValue}
              onChange={(event) => {

                setDisplayName(
                  event.target.value
                );

                setProfileFeedback(null);
              }}
              maxLength={50}
              autoComplete="nickname"
              required
              disabled={busy}
            />

            <span className="settings-field-hint">
              1文字以上50文字以内
            </span>

          </div>

          <div className="settings-field">

            <label>
              メールアドレス
            </label>

            <div className="settings-readonly-value">

              {user.email}

            </div>

          </div>

          <div className="settings-field">

            <label>
              公開ID
            </label>

            <div className="settings-public-id">

              <code>
                {user.public_id}
              </code>

              <button
                type="button"
                className="settings-copy-button"
                onClick={handleCopyId}
                aria-label="公開IDをコピー"
                title="公開IDをコピー"
              >

                {copied ? (
                  <Check size={18} />
                ) : (
                  <Copy size={18} />
                )}

              </button>

            </div>

            <span
              className="settings-field-hint"
              role="status"
            >

              {copied
                ? "公開IDをコピーしました。"
                : "このIDを使って他のユーザーから記録を共有してもらえます。"}

            </span>

          </div>

          <div className="settings-field">

            <label>
              登録日時
            </label>

            <div className="settings-readonly-value">

              {formatDate(user.created_at)}

            </div>

          </div>


          {/* プロフィール更新結果 */}

          {profileFeedback && (

            <div
              className={
                `settings-feedback settings-feedback-${profileFeedback.type}`
              }
              role={
                profileFeedback.type === "error"
                  ? "alert"
                  : "status"
              }
            >

              {profileFeedback.type === "success" ? (

                <CheckCircle2 size={19} />

              ) : (

                <AlertCircle size={19} />

              )}

              <span>
                {profileFeedback.message}
              </span>

            </div>

          )}

          <div className="settings-form-actions">

            <button
              type="submit"
              className="settings-button settings-primary"
              disabled={
                busy ||
                avatarDeleteOpen ||
                !nameValue.trim() ||
                nameValue.trim() ===
                  user.display_name
              }
            >

              {operation === "profile" ? (

                <LoaderCircle
                  size={17}
                  className="settings-spinner"
                />

              ) : (

                <Save size={17} />

              )}

              {operation === "profile"
                ? "保存中..."
                : "変更を保存"}

            </button>

          </div>

        </form>

      </section>


      {/* パスワード変更 */}

      <section className="settings-card">

        <div className="settings-card-heading">

          <LockKeyhole
            size={22}
            strokeWidth={1.5}
          />

          <h2>パスワード変更</h2>

        </div>

        <p className="settings-section-description">

          アカウントの安全性を保つため、
          現在のパスワードを入力してください。

        </p>

        <form
          className="settings-form"
          onSubmit={handlePasswordSubmit}
        >

          <PasswordField
            id="current-password"
            label="現在のパスワード"
            value={currentPassword}
            autoComplete="current-password"
            disabled={busy}
            onChange={(value) => {

              setCurrentPassword(value);

              setPasswordFeedback(null);
            }}
          />

          <PasswordField
            id="new-password"
            label="新しいパスワード"
            value={newPassword}
            autoComplete="new-password"
            disabled={busy}
            onChange={(value) => {

              setNewPassword(value);

              setPasswordFeedback(null);
            }}
          />

          <PasswordField
            id="confirm-password"
            label="新しいパスワード（確認）"
            value={confirmPassword}
            autoComplete="new-password"
            disabled={busy}
            onChange={(value) => {

              setConfirmPassword(value);

              setPasswordFeedback(null);
            }}
          />

          <p className="settings-field-hint">

            パスワードは8文字以上128文字以内で
            設定してください。

          </p>

          <p className="settings-password-notice">

            パスワード変更後はログアウトされます。
            新しいパスワードで再ログインしてください。

          </p>

          {passwordFeedback && (

            <div
              className={
                `settings-feedback settings-feedback-${passwordFeedback.type}`
              }
              role="alert"
            >

              <AlertCircle size={19} />

              <span>
                {passwordFeedback.message}
              </span>

            </div>

          )}

          <div className="settings-form-actions">

            <button
              type="submit"
              className="settings-button settings-primary"
              disabled={
                busy ||
                avatarDeleteOpen ||
                !currentPassword ||
                !newPassword ||
                !confirmPassword
              }
            >

              {operation === "password" ? (

                <LoaderCircle
                  size={17}
                  className="settings-spinner"
                />

              ) : (

                <LockKeyhole size={17} />

              )}

              {operation === "password"
                ? "変更中..."
                : "パスワードを変更"}

            </button>

          </div>

        </form>

      </section>


      {/* ログアウト */}

      <section className="settings-card settings-logout-card">

        <div className="settings-logout-content">

          <h2>ログアウト</h2>

          <p>
            現在のログイン状態を解除します。
          </p>

        </div>

        <button
          type="button"
          className="settings-button settings-outline-danger"
          onClick={handleLogout}
          disabled={busy}
        >

          <LogOut size={18} />

          ログアウト

        </button>

      </section>

    </div>
  );
}