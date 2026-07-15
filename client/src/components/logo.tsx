import Link from "next/link";
import { Gavel } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
    className,
    variant = "default"
}: {
    className?: string;
    /** "on-dark" renders white marks for fixed dark surfaces (brand panel) */
    variant?: "default" | "on-dark";
}) {
    return (
        <Link
            href="/"
            className={cn(
                "flex items-center gap-2 font-semibold",
                variant === "on-dark" ? "text-white" : "text-foreground",
                className
            )}
        >
            <span
                className={cn(
                    "flex size-8 items-center justify-center rounded-lg shadow-sm",
                    variant === "on-dark"
                        ? "bg-white/10 text-white ring-1 ring-white/25"
                        : "bg-primary text-primary-foreground"
                )}
            >
                <Gavel className="size-4" aria-hidden />
            </span>
            <span className="font-display text-xl tracking-tight">
                Bidora
            </span>
        </Link>
    );
}
