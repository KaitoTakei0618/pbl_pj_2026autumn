
import Image from "next/image";
import { LoaderCircle } from "lucide-react";

export default function AuthLoading() {
  return (
    <div
      className="auth-loading-screen"
      role="status"
    >
      <Image
        src="/brand/logo.svg"
        alt="オモマヂ"
        width={100}
        height={88}
        priority
      />

      <p className="auth-loading-brand">
        オモマヂ
      </p>

      <LoaderCircle
        size={24}
        strokeWidth={1.5}
        className="auth-spinner"
      />

      <p className="auth-loading-text">
        認証状態を確認しています...
      </p>
    </div>
  );
}
