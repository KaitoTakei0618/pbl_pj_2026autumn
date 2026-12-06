
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";


interface PdfPageControlsProps {
  pageNumber: number;
  pageCount: number;

  onPageChange: (page: number) => void;
}


export default function PdfPageControls({
  pageNumber,
  pageCount,
  onPageChange,
}: PdfPageControlsProps) {

  const [inputValue, setInputValue] =
    useState(String(pageNumber));


  function changePage(page: number) {
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > pageCount
    ) {
      return;
    }

    setInputValue(String(page));
    onPageChange(page);
  }


  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const page = Number(inputValue);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > pageCount
    ) {
      setInputValue(String(pageNumber));
      return;
    }

    changePage(page);
  }


  return (
    <div
      className="pdf-page-controls"
      role="group"
      aria-label="PDFのページ操作"
    >

      <button
        type="button"
        className="viewer-tool-button"
        onClick={() =>
          changePage(pageNumber - 1)
        }
        disabled={pageNumber <= 1}
        aria-label="前のページ"
        title="前のページ"
      >
        <ChevronLeft size={22} />
      </button>

      <form
        className="pdf-page-form"
        onSubmit={handleSubmit}
      >

        <input
          type="number"
          className="pdf-page-input"
          value={inputValue}
          min={1}
          max={pageCount}
          step={1}
          required
          onChange={(event) =>
            setInputValue(event.target.value)
          }
          aria-label="ページ番号"
        />

        <span className="pdf-page-total">
          / {pageCount}
        </span>

        <button
          type="submit"
          className="viewer-tool-button pdf-page-go"
        >
          移動
        </button>

      </form>

      <button
        type="button"
        className="viewer-tool-button"
        onClick={() =>
          changePage(pageNumber + 1)
        }
        disabled={pageNumber >= pageCount}
        aria-label="次のページ"
        title="次のページ"
      >
        <ChevronRight size={22} />
      </button>

    </div>
  );
}
