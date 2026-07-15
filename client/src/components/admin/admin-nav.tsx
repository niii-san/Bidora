"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin/analytics", label: "Analytics", staff: true },
  { href: "/admin/verifications", label: "Verifications", staff: true },
  { href: "/admin/listings", label: "Listing review", staff: true },
  { href: "/admin/reports", label: "Reports", staff: true },
  { href: "/admin/disputes", label: "Disputes", staff: true },
  { href: "/admin/bid-flags", label: "Shill flags", staff: true },
  { href: "/admin/users", label: "Users", staff: false },
  { href: "/admin/escrows", label: "Escrows", staff: false },
  { href: "/admin/categories", label: "Categories", staff: false },
  { href: "/admin/platform", label: "Platform", staff: false },
  { href: "/admin/audit", label: "Audit log", staff: false },
] as const;

export function AdminNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const links = LINKS.filter((link) => link.staff || role === "admin");

  return (
    <nav className="flex flex-wrap gap-1 border-b">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn(
            "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith(link.href)
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
