import { Gavel, ShieldCheck, Zap } from "lucide-react";
import { Logo } from "@/components/logo";

const highlights = [
  {
    icon: ShieldCheck,
    text: "Sessions secured with rotating, single-use tokens",
  },
  { icon: Gavel, text: "Transparent, real-time bid history on every lot" },
  { icon: Zap, text: "Skip the auction when sellers set a buy-now price" },
] as const;

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex flex-1">
      {/* Brand panel — fixed dark emerald, independent of the site theme */}
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-[linear-gradient(160deg,#065f46_0%,#064e3b_35%,#022c22_80%,#02241c_100%)] p-10 text-white lg:flex xl:p-14">
        <div aria-hidden className="absolute inset-0">
          <div className="absolute -top-24 -right-24 size-96 rounded-full bg-emerald-400/25 blur-3xl" />
          <div className="absolute -bottom-36 -left-20 size-96 rounded-full bg-teal-300/15 blur-3xl" />
          <div className="absolute inset-0 opacity-15 [background-image:radial-gradient(rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        </div>

        <Logo variant="on-dark" className="relative z-10" />

        {/* Mock live auction card */}
        <div className="relative z-10 mx-auto my-8 w-72 xl:w-80">
          <div
            aria-hidden
            className="absolute inset-0 translate-x-5 translate-y-4 rotate-3 rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur-sm"
          />
          <div className="relative -rotate-2 rounded-2xl bg-white p-4 text-neutral-900 shadow-2xl transition-transform duration-500 hover:rotate-0">
            <div className="relative mb-4 flex h-36 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 via-emerald-200 to-emerald-300 xl:h-40">
              <Gavel className="size-10 text-emerald-700/50" aria-hidden />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-sm">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                LIVE
              </span>
            </div>
            <p className="text-sm font-semibold">Vintage Leica M3 · 1955</p>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-xs text-neutral-500">Current bid</p>
                <p className="text-2xl font-bold tracking-tight text-emerald-700">
                  Rs 1,24,000
                </p>
              </div>
              <p className="pb-0.5 text-xs text-neutral-500">
                23 bids · 02:14 left
              </p>
            </div>
          </div>
          <div className="absolute -right-6 -bottom-4 rounded-full bg-emerald-400 px-3 py-1.5 text-xs font-bold text-emerald-950 shadow-lg">
            +Rs 5,000 bid placed
          </div>
        </div>

        <div className="relative z-10 grid max-w-md gap-5">
          <h2 className="font-display text-4xl leading-tight tracking-tight text-balance xl:text-[2.75rem]">
            Every great find has a final bid.
          </h2>
          <p className="text-white/70">
            List your items, watch the bids climb, and win the pieces you have
            been hunting for — all in one marketplace.
          </p>
          <ul className="mt-1 grid gap-3 text-sm text-white/80">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5">
                <Icon
                  className="size-4 shrink-0 text-emerald-300"
                  aria-hidden
                />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form column */}
      <main className="relative flex min-w-0 flex-1 flex-col bg-background">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-56 max-w-xl rounded-full bg-primary/10 blur-3xl"
        />
        <div className="relative z-10 flex items-center p-6 lg:hidden">
          <Logo />
        </div>
        <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-3 duration-500">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
