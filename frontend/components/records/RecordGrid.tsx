"use client";

import RecordCard from "./RecordCard";

import type {
  RecordCardShareInfo,
} from "./RecordCard";

import type {
  RecordData,
} from "../../types";


interface RecordGridProps {
  records: RecordData[];
  token: string;

  getShareInfo?: (
    record: RecordData
  ) => RecordCardShareInfo | undefined;

  onEdit?: (record: RecordData) => void;
  onShare?: (record: RecordData) => void;
  onDelete?: (record: RecordData) => void;
}


export default function RecordGrid({
  records,
  token,
  getShareInfo,
  onEdit,
  onShare,
  onDelete,
}: RecordGridProps) {

  return (
    <div className="record-grid">

      {records.map((record) => (
        <RecordCard
          key={record.id}
          record={record}
          token={token}
          shareInfo={getShareInfo?.(record)}
          onEdit={onEdit}
          onShare={onShare}
          onDelete={onDelete}
        />
      ))}

    </div>
  );
}