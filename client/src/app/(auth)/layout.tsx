import { Logo } from "@/components/logo";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-6 bg-muted/40 p-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-64 max-w-2xl rounded-full bg-primary/10 blur-3xl"
      />
      <Logo />
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
