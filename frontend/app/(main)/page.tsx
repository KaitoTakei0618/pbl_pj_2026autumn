
import Link from "next/link";

import { CloudUpload } from "lucide-react";

import Hero from "../../components/home/Hero";
import RecentRecords from "../../components/home/RecentRecords";


export default function HomePage() {
  return (
    <div className="home-page fade-in">

      <Hero />

      <RecentRecords />

      <section className="upload-panel">

        <CloudUpload
          size={38}
          strokeWidth={1.3}
        />

        <h2>写真・PDFを追加</h2>

        <Link
          href="/upload"
          className="primary-button"
        >
          アップロード
        </Link>

      </section>

    </div>
  );
}
