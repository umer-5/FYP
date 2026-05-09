import { cn } from "@/lib/utils"

const markVariants = {
  full: { wrap: "h-[4.5rem] w-[5.5rem]", img: "h-[3.75rem] w-auto" },
  compact: { wrap: "h-14 w-[4.25rem]", img: "h-11 w-auto" },
  minimal: { wrap: "h-11 w-14", img: "h-9 w-auto" },
  micro: { wrap: "h-8 w-10", img: "h-7 w-auto" },
} as const

export type SkyMoveLogoMarkVariant = keyof typeof markVariants

export type SkyMoveLogoMarkProps = {
  variant?: SkyMoveLogoMarkVariant
  className?: string
}

/** SkyMove mark with sweep “shine” (no wordmark). */
export function SkyMoveLogoMark({
  variant = "full",
  className,
}: SkyMoveLogoMarkProps) {
  const cfg = markVariants[variant]
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center isolate",
        cfg.wrap,
        className
      )}
    >
      <img
        src="/LOGO.svg"
        alt=""
        className={cn("relative z-0 object-contain drop-shadow-sm", cfg.img)}
      />
      <div
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-md"
        aria-hidden
      >
        <div className="absolute inset-y-[-10%] left-0 w-[55%] bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-95 mix-blend-overlay animate-logo-shine motion-reduce:animate-none" />
      </div>
    </div>
  )
}

const loaderGap: Record<SkyMoveLogoMarkVariant, string> = {
  full: "gap-5",
  compact: "gap-3",
  minimal: "gap-2",
  micro: "gap-1",
}

const messageClass: Record<SkyMoveLogoMarkVariant, string> = {
  full: "text-sm text-slate-600",
  compact: "text-xs text-slate-600",
  minimal: "text-xs text-slate-600",
  micro: "text-[10px] text-slate-600",
}

const wordmarkClass: Record<SkyMoveLogoMarkVariant, string> = {
  full: "text-lg font-semibold tracking-tight text-slate-900",
  compact: "text-sm font-semibold tracking-tight text-slate-900",
  minimal: "text-xs font-semibold tracking-tight text-slate-900",
  micro: "text-[10px] font-semibold tracking-tight text-slate-900",
}

export type SkyMoveLogoLoaderProps = {
  variant?: SkyMoveLogoMarkVariant
  message?: string
  /** Defaults to true when variant is `full`, otherwise false. */
  showWordmark?: boolean
  className?: string
}

/** Mark + optional “SkyMove Taxis” + optional status line. */
export function SkyMoveLogoLoader({
  variant = "full",
  message,
  showWordmark,
  className,
}: SkyMoveLogoLoaderProps) {
  const showTitle = showWordmark ?? variant === "full"

  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        loaderGap[variant],
        className
      )}
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label={!showTitle && !message ? "Loading" : undefined}
    >
      <div className="flex flex-col items-center gap-2">
        <SkyMoveLogoMark variant={variant} />
        {showTitle ? (
          <span className={wordmarkClass[variant]}>SkyMove Taxis</span>
        ) : null}
      </div>
      {message ? <p className={messageClass[variant]}>{message}</p> : null}
    </div>
  )
}
