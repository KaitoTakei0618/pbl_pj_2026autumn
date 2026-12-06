
"use client";

import {
  Search,
  X,
  Images,
  ImageIcon,
  FileText,
  ArrowDownUp,
} from "lucide-react";


export type RecordFilter =
  | "all"
  | "image"
  | "pdf";

export type RecordSort =
  | "newest"
  | "oldest";


interface RecordToolbarProps {
  search: string;
  filter: RecordFilter;
  sort: RecordSort;

  onSearchChange: (value: string) => void;
  onFilterChange: (value: RecordFilter) => void;
  onSortChange: (value: RecordSort) => void;
}


export default function RecordToolbar({
  search,
  filter,
  sort,
  onSearchChange,
  onFilterChange,
  onSortChange,
}: RecordToolbarProps) {

  return (
    <div className="record-toolbar">

      {/* タイトル検索 */}
      <div className="record-search-wrapper">

        <Search
          size={19}
          className="record-search-icon"
        />

        <input
          type="search"
          className="record-search-input"
          placeholder="記録のタイトルを検索"
          aria-label="記録のタイトルを検索"
          value={search}
          onChange={(event) =>
            onSearchChange(event.target.value)
          }
        />

        {search && (
          <button
            type="button"
            className="record-search-clear"
            onClick={() => onSearchChange("")}
            aria-label="検索文字をクリア"
          >
            <X size={18} />
          </button>
        )}

      </div>

      <div className="record-toolbar-bottom">

        {/* ファイル形式による絞り込み */}
        <div
          className="record-filter-group"
          role="group"
          aria-label="ファイル形式"
        >

          <button
            type="button"
            className={`record-filter-button ${
              filter === "all" ? "active" : ""
            }`}
            onClick={() => onFilterChange("all")}
            aria-pressed={filter === "all"}
          >
            <Images size={16} />
            すべて
          </button>

          <button
            type="button"
            className={`record-filter-button ${
              filter === "image" ? "active" : ""
            }`}
            onClick={() => onFilterChange("image")}
            aria-pressed={filter === "image"}
          >
            <ImageIcon size={16} />
            写真
          </button>

          <button
            type="button"
            className={`record-filter-button ${
              filter === "pdf" ? "active" : ""
            }`}
            onClick={() => onFilterChange("pdf")}
            aria-pressed={filter === "pdf"}
          >
            <FileText size={16} />
            PDF
          </button>

        </div>

        {/* 並べ替え */}
        <div className="record-sort-wrapper">

          <ArrowDownUp size={16} />

          <select
            className="record-sort-select"
            aria-label="記録の並べ替え"
            value={sort}
            onChange={(event) =>
              onSortChange(
                event.target.value as RecordSort
              )
            }
          >
            <option value="newest">
              新しい順
            </option>

            <option value="oldest">
              古い順
            </option>
          </select>

        </div>

      </div>

    </div>
  );
}
