import { cn } from "../../lib/utils";

type SpinnerProps = {
  className?: string;
  label?: string;
};

/** 全页/区块通用 loading */
export function Spinner({ className, label = "Loading" }: SpinnerProps) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center gap-3 text-muted-foreground", className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span
        className="size-8 animate-spin rounded-full border-2 border-muted border-t-foreground"
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <Spinner label={label} />
    </main>
  );
}
