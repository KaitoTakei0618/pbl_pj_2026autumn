
import Image from "next/image";
import Link from "next/link";

export default function AuthBrand() {
  return (
    <Link href="/" className="auth-brand">
      <Image
        src="/brand/logo.svg"
        alt=""
        width={110}
        height={96}
        priority
      />

      <span className="auth-brand-name">
        オモマヂ
      </span>

      <span className="auth-brand-english">
        OMOMAJI
      </span>
    </Link>
  );
}
