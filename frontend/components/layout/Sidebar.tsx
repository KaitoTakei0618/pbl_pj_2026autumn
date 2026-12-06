
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  House,
  Images,
  Upload,
  Users,
  Settings,
  CircleUserRound,
} from "lucide-react";

import Logo from "../ui/Logo";

const navigation = [
  {
    label: "ホーム",
    href: "/",
    icon: House,
  },
  {
    label: "記録一覧",
    href: "/records",
    icon: Images,
  },
  {
    label: "アップロード",
    href: "/upload",
    icon: Upload,
  },
  {
    label: "共有",
    href: "/shared",
    icon: Users,
  },
  {
    label: "設定",
    href: "/settings",
    icon: Settings,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Logo />

      <div className="sidebar-divider" />

      <nav
        className="sidebar-nav"
        aria-label="メインナビゲーション"
      >
        {navigation.map((item) => {
          const Icon = item.icon;

          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(
                  `${item.href}/`
                );

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                `sidebar-link ${
                  isActive ? "active" : ""
                }`
              }
              aria-current={
                isActive ? "page" : undefined
              }
            >
              <Icon size={20} strokeWidth={1.5} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-divider" />

        <Link
          href="/login"
          className="sidebar-link"
        >
          <CircleUserRound
            size={22}
            strokeWidth={1.5}
          />
          <span>アカウント</span>
        </Link>
      </div>
    </aside>
  );
}
