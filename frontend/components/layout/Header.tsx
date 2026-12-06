
import Link from "next/link";
import { CircleUserRound, ChevronDown } from "lucide-react";

export default function Header() {
  return (
    <header className="app-header">
      <Link
        href="/login"
        className="header-account"
      >
        <CircleUserRound
          size={30}
          strokeWidth={1.3}
        />

        <span>アカウント</span>

        <ChevronDown
          size={16}
          strokeWidth={1.5}
        />
      </Link>
    </header>
  );
}
