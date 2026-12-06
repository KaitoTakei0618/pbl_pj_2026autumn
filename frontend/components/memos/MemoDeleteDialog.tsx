"use client";

import {
  useEffect,
  useRef,
} from "react";

import {
  Trash2,
  AlertTriangle,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import type { MemoData } from "../../types";


interface MemoDeleteDialogProps {
  memo: MemoData;
  saving: boolean;
  error: string;

  onConfirm: () => Promise<void>;
  onCancel: () => void;
}


export default function MemoDeleteDialog({
  memo,
  saving,
  error,
  onConfirm,
  onCancel,
}: MemoDeleteDialogProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);


  useEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {

      if (dialog.open) {
        dialog.close();
      }

    };

  }, []);


  function handleCancel() {

    if (!saving) {
      onCancel();
    }

  }


  return (

    <dialog
      ref={dialogRef}
      className="memo-delete-dialog"
      aria-labelledby="memo-delete-title"

      onCancel={(event) => {

        event.preventDefault();

        handleCancel();

      }}
    >

      <div className="memo-delete-body">

        <div className="memo-delete-icon">

          <AlertTriangle size={30} />

        </div>

        <h2 id="memo-delete-title">

          メモを削除しますか？

        </h2>

        <p className="memo-delete-target">

          {memo.title}

        </p>

        <p className="memo-delete-description">

          このメモと対応するマーカー、
          添付されているすべての画像が削除されます。

          <br />
          <br />

          記録本体や他のメモは削除されません。

          <br />
          <br />

          <strong>

            削除したデータは元に戻せません。

          </strong>

        </p>


        {error && (

          <div
            className="memo-create-error"
            role="alert"
          >

            <AlertCircle size={18} />

            <span>{error}</span>

          </div>

        )}


        <div className="memo-delete-actions">

          <button
            type="button"
            className="memo-create-cancel"
            disabled={saving}
            onClick={handleCancel}
            autoFocus
          >

            キャンセル

          </button>


          <button
            type="button"
            className="memo-delete-confirm"
            disabled={saving}

            onClick={() => {
              void onConfirm();
            }}
          >

            {saving ? (

              <>

                <LoaderCircle
                  size={17}
                  className="auth-spinner"
                />

                削除中...

              </>

            ) : (

              <>

                <Trash2 size={17} />

                削除する

              </>

            )}

          </button>

        </div>

      </div>

    </dialog>

  );

}