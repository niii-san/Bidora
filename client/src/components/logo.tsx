import Link from "next/link";
import { Gavel } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
    return (
        <Link
            href="/"
            className={cn(
                "flex items-center gap-2 font-semibold text-foreground",
                className
            )}
        >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Gavel className="size-4" aria-hidden />
            </span>
            <span className="text-lg tracking-tight">Bidora</span>
        </Link>
    );
}
