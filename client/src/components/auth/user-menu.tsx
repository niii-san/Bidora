"use client";

import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { User } from "@/lib/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    className="h-10 gap-2 px-2"
                    aria-label="Open account menu"
                >
                    <Avatar className="size-8">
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
