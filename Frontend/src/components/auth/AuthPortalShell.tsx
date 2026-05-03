import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  appAuthBackdrop,
  appAuthCard,
  appAuthIconWrap,
  appAuthOuter,
  appAuthRoot,
} from "@/lib/app-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const portalBadge: Record<
  "customer" | "driver" | "admin",
  { label: string; className: string }
> = {
  customer: {
    label: "Customer",
    className:
      "border-sky-200/90 bg-sky-50/90 text-sky-900 ring-1 ring-sky-100/80",
  },
  driver: {
    label: "Driver",
    className:
      "border-emerald-200/90 bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-100/80",
  },
  admin: {
    label: "Administrator",
    className:
      "border-violet-200/90 bg-violet-50/90 text-violet-950 ring-1 ring-violet-100/80",
  },
};

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div
      className="flex justify-center gap-2 pt-0.5"
      role="status"
      aria-label={`Step ${current + 1} of ${total}`}
    >
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 rounded-full transition-all duration-300",
            i === current ? "w-8 bg-primary" : "w-1.5 bg-slate-200"
          )}
        />
      ))}
    </div>
  );
}

type AuthPortalShellProps = {
  portal: keyof typeof portalBadge;
  icon: LucideIcon;
  title: string;
  description: string;
  stepIndex: number;
  stepCount: number;
  topBar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPortalShell({
  portal,
  icon: Icon,
  title,
  description,
  stepIndex,
  stepCount,
  topBar,
  children,
  footer,
}: AuthPortalShellProps) {
  const badge = portalBadge[portal];
  return (
    <div className={appAuthRoot}>
      <div className={appAuthBackdrop} aria-hidden />
      <div className={appAuthOuter}>
        <div className="w-full max-w-md space-y-5">
          {topBar}
          <Card className={cn(appAuthCard, "overflow-hidden shadow-slate-300/30")}>
            <CardHeader className="space-y-4 pb-2 text-center">
              <div className={appAuthIconWrap}>
                <Icon className="h-7 w-7 text-primary" strokeWidth={1.75} />
              </div>
              <span
                className={cn(
                  "inline-flex max-w-full items-center justify-center self-center text-center",
                  "rounded-full border px-4 py-1 text-[11px] font-semibold uppercase tracking-wider",
                  badge.className
                )}
              >
                {badge.label}
              </span>
              <div className="space-y-3">
                <StepDots current={stepIndex} total={stepCount} />
                <CardTitle className="text-2xl font-semibold tracking-tight text-slate-900">
                  {title}
                </CardTitle>
                <CardDescription className="text-[15px] leading-relaxed text-slate-600">
                  {description}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 pb-8 pt-0">{children}</CardContent>
          </Card>
          {footer ?? (
            <p className="text-center text-xs leading-relaxed text-slate-500">
              Encrypted connection ·{" "}
              <span className="font-medium text-slate-600">SkyMove</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

type AuthLoadingProps = { message?: string };

export function AuthSessionLoading({ message }: AuthLoadingProps) {
  return (
    <div className={appAuthRoot}>
      <div className={appAuthBackdrop} aria-hidden />
      <div className={appAuthOuter}>
        <Card
          className={cn(
            appAuthCard,
            "mx-auto w-full max-w-md p-10 shadow-slate-300/30"
          )}
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <Loader2
              className="h-9 w-9 animate-spin text-primary"
              aria-hidden
            />
            <p className="text-sm font-medium text-slate-600">
              {message ?? "Checking your session…"}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
