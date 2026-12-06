
import Image from "next/image";
import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="brand-logo">
      <Image
        src="/brand/logo.svg"
        alt=""
        width={120}
        height={105}
        priority
      />

      <span className="brand-name">
        オモマヂ
      </span>

      <span className="brand-english">
        OMOMAJI
      </span>
    </Link>
  );
}
