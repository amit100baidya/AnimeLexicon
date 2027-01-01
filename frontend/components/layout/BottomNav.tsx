"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Users, Bell, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { notificationsApi } from "@/lib/api";

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/community", label: "Community", icon: Users },
  { href: "/notifications", label: "Alerts", icon: Bell, badge: true },
  { href: "/profile", label: "Profile", icon: User },
];

export function BottomNav() {
  const pathname = usePathname();
  const { token } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    notificationsApi
      .getAll(token)
      .then((res) => {
        if (active && res) setUnreadCount(res.filter((n) => !n.is_read).length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, pathname]);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass-strong border-t border-[var(--border)] px-2 py-2 shadow-2xl">
      <div className="flex items-center justify-around">
        {MOBILE_NAV.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname === tab.href;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all relative",
                isActive
                  ? "text-[var(--primary)] font-bold scale-105"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight">{tab.label}</span>
              {tab.badge && unreadCount > 0 && (
                <span className="absolute top-1 right-3 w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
