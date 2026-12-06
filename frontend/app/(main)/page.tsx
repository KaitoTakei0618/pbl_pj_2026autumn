
import Link from "next/link";

import {
  Clock3,
  ArrowRight,
  Images,
  CloudUpload,
} from "lucide-react";

import Hero from "../../components/home/Hero";

export default function Home() {
  return (
    <div className="home-page fade-in">

      <Hero />

      {/* 最近の記録 */}
      <section className="recent-section">

        <div className="section-heading">
          <h2>
            <Clock3
              size={24}
              strokeWidth={1.5}
            />
            最近の記録
          </h2>

          <Link
            href="/records"
            className="section-link"
          >
            すべて見る
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="empty-records">
          <Images
            size={36}
            strokeWidth={1}
          />

          <p>まだ記録がありません</p>
        </div>

      </section>

      {/* アップロードへの導線 */}
      <section className="upload-panel">

        <CloudUpload
          size={44}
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
