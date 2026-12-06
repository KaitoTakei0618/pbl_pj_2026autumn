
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
import { useAuth } from "../../contexts/AuthContext";

const navigationItems = [
  {
    href: "/",
    label: "ホーム",
    icon: House,
  },
  {
    href: "/records",
    label: "記録一覧",
    icon: Images,
  },
  {
    href: "/upload",
    label: "アップロード",
    icon: Upload,
  },
  {
    href: "/shared",
    label: "共有",
    icon: Users,
  },
  {
    href: "/settings",
    label: "設定",
    icon: Settings,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const { user } = useAuth();

  return (
    <aside className="sidebar">

      <Logo />

      <div className="sidebar-divider" />

      <nav className="sidebar-nav">

        {navigationItems.map((item) => {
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
                isActive
                  ? "sidebar-link active"
                  : "sidebar-link"
              }
              aria-current={
                isActive ? "page" : undefined
              }
            >

              <Icon
                size={21}
                strokeWidth={1.5}
              />

              <span>{item.label}</span>

            </Link>
          );
        })}

      </nav>

      <div className="sidebar-bottom">

        <div className="sidebar-divider" />

        <Link
          href="/settings"
          className="sidebar-link sidebar-user"
        >

          <CircleUserRound
            size={24}
            strokeWidth={1.5}
          />

          <span>
            {user?.display_name ?? "アカウント"}
          </span>

        </Link>

      </div>

    </aside>
  );
}
