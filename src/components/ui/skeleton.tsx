import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "ds-skeleton rounded-xl border border-[var(--ds-border)]",
        className
      )}
      {...props}
    />
  );
}
