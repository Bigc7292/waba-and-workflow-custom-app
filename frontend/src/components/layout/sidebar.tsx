"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  MessageSquare,
  Users,
  Workflow,
  Megaphone,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface SidebarProps {
  pathname: string;
  open: boolean;
  onClose: () => void;
  isMobile: boolean;
}

const navigation = [
  { name: "Inbox", href: "/inbox", icon: MessageSquare },
  { name: "Contacts", href: "/contacts", icon: Users },
  { name: "Workflows", href: "/workflows", icon: Workflow },
  { name: "Broadcasts", href: "/broadcasts", icon: Megaphone },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({ pathname, open, onClose, isMobile }: SidebarProps) {
  const [collapsed, setCollapsed] = React.useState(false);

  if (isMobile) {
    return (
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full w-64 bg-card border-r border-border transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between px-4 border-b border-border">
            <Link href="/inbox" className="flex items-center gap-2 font-bold text-xl text-primary">
              <MessageSquare className="h-6 w-6" />
              <span>Respond.io</span>
            </Link>
            <button
              onClick={onClose}
              className="p-2 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Close sidebar"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 p-4" role="navigation" aria-label="Main navigation">
            {navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-40 h-screen bg-card border-r border-border transition-all duration-200",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          <Link href="/inbox" className="flex items-center gap-2 font-bold text-xl text-primary">
            <MessageSquare className="h-6 w-6" />
            {!collapsed && <span>Respond.io</span>}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("p-2 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground", collapsed && "ml-auto")}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <nav className="flex-1 space-y-1 p-4" role="navigation" aria-label="Main navigation">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? item.name : undefined}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                {!collapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-border">
          {!collapsed && (
            <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
              <p className="font-medium">Keyboard Shortcuts</p>
              <div className="mt-2 space-y-1">
                <kbd className="px-1.5 py-0.5 bg-background rounded text-[10px]">⌘K</kbd> Command palette
                <br />
                <kbd className="px-1.5 py-0.5 bg-background rounded text-[10px]">⌘B</kbd> Toggle sidebar
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
