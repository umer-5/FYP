/**
 * Shared layout tokens for customer & driver apps (same visual language as admin).
 * Brand orange #f97015 stays on CTAs; no API changes.
 */
export const appPageBackground =
  "min-h-screen bg-gradient-to-b from-gray-50 to-gray-100/80 text-gray-900 antialiased"

export const appHeaderBar =
  "sticky top-0 z-50 border-b border-gray-200/80 bg-white/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/90"

export const appHeaderBarInner = "mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-4 md:px-8"

export const appPageBody = "mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8"

export const appDashboardRoot = "flex min-h-screen bg-gray-50 text-gray-900"

export const appSidebarBase =
  "relative flex min-h-screen flex-shrink-0 flex-col border-r border-gray-200/80 bg-white shadow-[4px_0_24px_-12px_rgba(0,0,0,0.06)]"

export const appMainColumn =
  "flex min-h-0 min-w-0 flex-1 flex-col bg-gradient-to-b from-gray-50 via-white to-gray-50/80 text-gray-900"

export const appMainInner = "mx-auto w-full max-w-7xl flex-1 px-4 py-4 md:px-8 md:py-8"

/** Centered auth / empty states */
export const appCenteredScreen =
  "flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100/80 p-4 text-gray-900"

/** Top nav used on Dashboard-style shells */
export const appTopNav =
  "sticky top-0 z-50 border-b border-gray-200/80 bg-white/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/90"

export const appTopNavInner =
  "mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-8"

/** Cards on gray pages */
export const appCardSurface = "rounded-xl border border-gray-200/80 bg-white shadow-sm"

/** Full-screen auth (customer / driver / admin) — gradient + optional radial brand glow */
export const appAuthRoot =
  "relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-white to-orange-50/30 text-slate-900 antialiased"

export const appAuthBackdrop =
  "pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_100%_65%_at_50%_-20%,rgba(249,112,21,0.16),transparent_58%)]"

export const appAuthOuter =
  "relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:py-14"

export const appAuthInner = "w-full max-w-md space-y-5"

export const appAuthCard =
  "rounded-2xl border border-slate-200/90 bg-white/95 text-slate-900 shadow-xl shadow-slate-300/25 backdrop-blur-md"

export const appAuthIconWrap =
  "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent ring-1 ring-primary/15"

/** Primary fields on auth screens */
export const appAuthInput =
  "h-11 rounded-lg border-slate-200/90 bg-white text-base shadow-sm transition-shadow placeholder:text-slate-400 focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20"

/** OTP / code entry */
export const appAuthOtpInput =
  "h-14 rounded-xl border-slate-200/90 bg-slate-50/80 text-center text-2xl font-semibold tracking-[0.35em] shadow-inner focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-primary/20"
