
"use client";

import RecordCard from "./RecordCard";

import type {
  RecordData,
} from "../../types";


interface RecordGridProps {
  records: RecordData[];
  token: string;

  onEdit?: (record: RecordData) => void;
  onDelete?: (record: RecordData) => void;
}


export default function RecordGrid({
  records,
  token,
  onEdit,
  onDelete,
}: RecordGridProps) {

  return (
    <div className="record-grid">

      {records.map((record) => (
        <RecordCard
          key={record.id}
          record={record}
          token={token}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}

    </div>
  );
}
