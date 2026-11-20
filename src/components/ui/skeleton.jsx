import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-md bg-[#e4edf2]", className)} {...props} />;
}
