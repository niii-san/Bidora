"use client";

import { useTransition } from "react";
import Link from "next/link";
import {
    Bell,
    Gavel,
    Heart,
    Package,
    LayoutDashboard,
    Loader2,
    LogOut,
    Settings,
    ShieldCheck,
    Tag,
    UserRound,
    Wallet
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { User } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

function initials(fullName: string) {
    return fullName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]!.toUpperCase())
        .join("");
}

export function UserMenu({ user }: { user: User }) {
    const [isPending, startTransition] = useTransition();
    const avatarSrc = mediaUrl(user.avatarUrl);
    const isStaff = user.role === "admin" || user.role === "moderator";

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    className="h-10 gap-2 px-2"
                    aria-label="Open account menu"
                >
                    <Avatar className="size-8">
                        {avatarSrc && (
                            <AvatarImage src={avatarSrc} alt="" />
                        )}
                        <AvatarFallback className="bg-accent text-accent-foreground text-xs font-semibold">
                            {initials(user.fullName)}
                        </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-sm font-medium sm:inline">
                        {user.fullName}
                    </span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                    <div className="grid gap-0.5">
                        <span className="text-sm font-medium">
                            {user.fullName}
                        </span>
                        <span className="text-xs font-normal text-muted-foreground">
                            {user.emailAddress}
                        </span>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/dashboard">
                        <LayoutDashboard className="size-4" aria-hidden />
                        Dashboard
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/my-listings">
                        <Tag className="size-4" aria-hidden />
                        My listings
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/sell">
                        <Gavel className="size-4" aria-hidden />
                        Sell an item
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/watchlist">
                        <Heart className="size-4" aria-hidden />
                        Watchlist
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/notifications">
                        <Bell className="size-4" aria-hidden />
                        Notifications
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/orders">
                        <Package className="size-4" aria-hidden />
                        Orders
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/wallet">
                        <Wallet className="size-4" aria-hidden />
                        Wallet
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href={`/users/${user.id}`}>
                        <UserRound className="size-4" aria-hidden />
                        My profile
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/settings">
                        <Settings className="size-4" aria-hidden />
                        Settings
                    </Link>
                </DropdownMenuItem>
                {isStaff && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link href="/admin">
                                <ShieldCheck className="size-4" aria-hidden />
                                Staff area
                            </Link>
                        </DropdownMenuItem>
                    </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    variant="destructive"
                    disabled={isPending}
                    onSelect={(event) => {
                        event.preventDefault();
                        startTransition(() => logoutAction());
                    }}
                >
                    {isPending ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                        <LogOut className="size-4" aria-hidden />
                    )}
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
