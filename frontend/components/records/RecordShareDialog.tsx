"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  Search,
  Share2,
  UserRound,
  UserMinus,
  Users,
  ImageIcon,
  FileText,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import RecordDialog from "./RecordDialog";

import RecordShareRevokeDialog
  from "./RecordShareRevokeDialog";

import {
  useRecordShares,
} from "../../hooks/useRecordShares";

import type {
  RecordData,
  RecordShareData,
} from "../../types";


interface RecordShareDialogProps {
  record: RecordData;
  token: string;
  currentPublicId: string;

  onClose: () => void;
  onUnauthorized: () => void;
}


export default function RecordShareDialog({
  record,
  token,
  currentPublicId,
  onClose,
  onUnauthorized,
}: RecordShareDialogProps) {

  const {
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

  } = useRecordShares({
    recordId: record.id,
    token,
    currentPublicId,
    onUnauthorized,
  });


  const [revokeTarget, setRevokeTarget] =
    useState<RecordShareData | null>(null);


  const interactionDisabled =
    busy ||
    Boolean(listError) ||
    revokeTarget !== null;


  // =========================
  // ユーザー検索
  // =========================

  function handleSearch(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (interactionDisabled) return;

    void searchUser();
  }


  // =========================
  // 共有登録
  // =========================

  async function handleShare() {

    if (interactionDisabled) return;

    await shareRecord();
  }


  // =========================
  // 共有解除確認
  // =========================

  function handleOpenRevoke(
    share: RecordShareData
  ) {

    if (interactionDisabled) return;

    clearError();

    setRevokeTarget(share);
  }


  function handleCancelRevoke() {

    if (revokingId !== null) return;

    clearError();

    setRevokeTarget(null);
  }


  async function handleConfirmRevoke() {

    if (
      !revokeTarget ||
      revokingId !== null
    ) return;

    const succeeded = await revokeShare(
      revokeTarget.id
    );

    if (succeeded) {
      setRevokeTarget(null);
    }
  }


  // =========================
  // ダイアログを閉じる
  // =========================

  function handleClose() {

    if (
      searching ||
      sharing ||
      revokingId !== null ||
      revokeTarget
    ) return;

    onClose();
  }


  return (
    <>

      <RecordDialog
        title="記録を共有する"
        onClose={handleClose}
        busy={
          searching ||
          sharing ||
          revokingId !== null ||
          revokeTarget !== null
        }
      >

        <div className="record-share-content">

          {/* 共有対象の記録 */}

          <div className="record-share-target">

            <div className="record-share-target-icon">

              {record.file_type === "image" ? (
                <ImageIcon size={26} />
              ) : (
                <FileText size={26} />
              )}

            </div>

            <div className="record-share-target-info">

              <strong>{record.title}</strong>

              <span>
                {record.file_type === "image"
                  ? "写真"
                  : `PDF・${record.page_count}ページ`}
              </span>

            </div>

          </div>

          <p className="record-share-help">
            この記録と、関連するすべてのメモ・
            添付画像を共有します。
            共有相手は閲覧のみ可能です。
          </p>


          {/* 公開ID検索 */}

          <form
            className="record-share-search-form"
            onSubmit={handleSearch}
          >

            <label htmlFor="share-public-id">
              共有相手の公開ID
            </label>

            <div className="record-share-search-row">

              <input
                id="share-public-id"
                type="text"
                className="record-dialog-input"
                value={publicId}
                onChange={(event) =>
                  changePublicId(event.target.value)
                }
                placeholder="公開IDを入力"
                autoComplete="off"
                spellCheck={false}
                disabled={interactionDisabled}
              />

              <button
                type="submit"
                className="primary-button"
                disabled={
                  interactionDisabled ||
                  !publicId.trim()
                }
              >

                {searching ? (
                  <LoaderCircle
                    size={17}
                    className="auth-spinner"
                  />
                ) : (
                  <Search size={17} />
                )}

                検索

              </button>

            </div>

            <p className="record-share-help">
              相手のアカウント情報に表示されている
              32文字の公開IDを入力してください。
            </p>

          </form>


          {/* ユーザー検索結果 */}

          {searchResult && (

            <div className="record-share-result">

              <span className="record-share-section-label">
                検索結果
              </span>

              <div className="record-share-user-row">

                <div className="record-share-avatar">
                  <UserRound size={21} />
                </div>

                <div className="record-share-user-info">

                  <strong>
                    {searchResult.display_name}
                  </strong>

                  <span>
                    {searchResult.public_id}
                  </span>

                </div>

              </div>

              {alreadyShared ? (

                <div className="record-share-already">

                  <CheckCircle2 size={17} />

                  既に共有されています

                </div>

              ) : (

                <button
                  type="button"
                  className="primary-button record-share-submit"
                  onClick={() => void handleShare()}
                  disabled={interactionDisabled}
                >

                  {sharing ? (
                    <LoaderCircle
                      size={18}
                      className="auth-spinner"
                    />
                  ) : (
                    <Share2 size={18} />
                  )}

                  {sharing
                    ? "共有中..."
                    : "このユーザーに共有する"}

                </button>

              )}

            </div>

          )}


          {/* エラー・成功通知 */}

          {error && !revokeTarget && (

            <div
              className="record-dialog-error"
              role="alert"
            >

              <AlertCircle size={18} />

              <span>{error}</span>

            </div>

          )}


          {notice && (

            <div
              className="record-share-notice"
              role="status"
            >

              <CheckCircle2 size={19} />

              <span>{notice}</span>

            </div>

          )}


          {/* 共有相手一覧 */}

          <section className="record-share-list">

            <div className="record-share-list-heading">

              <div className="record-share-list-title">

                <Users size={19} />

                <h3>共有中のユーザー</h3>

                {!loading && !listError && (
                  <span>{shares.length}人</span>
                )}

              </div>

              <button
                type="button"
                className="records-refresh-button"
                onClick={reload}
                disabled={
                  busy ||
                  revokeTarget !== null
                }
                aria-label="共有相手一覧を更新"
                title="共有相手一覧を更新"
              >

                <RefreshCw size={17} />

              </button>

            </div>


            {loading ? (

              <div className="record-share-state">

                <LoaderCircle
                  size={23}
                  className="auth-spinner"
                />

                <p>読み込み中...</p>

              </div>

            ) : listError ? (

              <div className="record-share-state">

                <AlertCircle size={25} />

                <p role="alert">{listError}</p>

                <button
                  type="button"
                  className="auth-secondary-button"
                  onClick={reload}
                >
                  <RefreshCw size={16} />
                  再試行
                </button>

              </div>

            ) : shares.length === 0 ? (

              <div className="record-share-state">

                <Users
                  size={30}
                  strokeWidth={1.4}
                />

                <p>
                  まだ誰にも共有していません。
                </p>

              </div>

            ) : (

              <div className="record-share-users">

                {shares.map((share) => (

                  <div
                    key={share.id}
                    className="record-share-list-item"
                  >

                    <div className="record-share-avatar">
                      <UserRound size={20} />
                    </div>

                    <div className="record-share-user-info">

                      <strong>
                        {share.user.display_name}
                      </strong>

                      <span className="record-share-public-id">
                        {share.user.public_id}
                      </span>

                      <span className="record-share-permission">
                        閲覧のみ
                      </span>

                    </div>

                    <button
                      type="button"
                      className="record-share-revoke-button"
                      onClick={() =>
                        handleOpenRevoke(share)
                      }
                      disabled={interactionDisabled}
                    >

                      <UserMinus size={15} />

                      共有解除

                    </button>

                  </div>

                ))}

              </div>

            )}

          </section>


          {/* 閉じるボタン */}

          <div className="record-dialog-actions">

            <button
              type="button"
              className="auth-secondary-button"
              onClick={handleClose}
              disabled={
                searching ||
                sharing ||
                revokingId !== null ||
                revokeTarget !== null
              }
            >
              閉じる
            </button>

          </div>

        </div>

      </RecordDialog>


      {/* 共有解除確認ダイアログ */}

      {revokeTarget && (

        <RecordShareRevokeDialog
          share={revokeTarget}
          recordTitle={record.title}
          saving={revokingId !== null}
          error={error}
          onConfirm={handleConfirmRevoke}
          onCancel={handleCancelRevoke}
        />

      )}

    </>
  );
}