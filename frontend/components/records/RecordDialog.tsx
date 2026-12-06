
"use client";

import {
  useEffect,
  useRef,
  useId,
} from "react";

import type { ReactNode } from "react";

import { X } from "lucide-react";


interface RecordDialogProps {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}


export default function RecordDialog({
  title,
  children,
  onClose,
  busy = false,
}: RecordDialogProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const titleId = useId();


  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };

  }, []);


  return (
    <dialog
      ref={dialogRef}
      className="record-dialog"
      aria-labelledby={titleId}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onClose();
        }
      }}
    >

      <div className="record-dialog-header">

        <h2 id={titleId}>
          {title}
        </h2>

        <button
          type="button"
          className="record-dialog-close"
          onClick={onClose}
          disabled={busy}
          aria-label="閉じる"
        >
          <X size={22} />
        </button>

      </div>

      {children}

    </dialog>
  );
}
