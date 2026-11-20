import { cn } from "@/lib/utils";

const variants = {
  upcoming: "border-[#e4f1f7] bg-[#eaf4f8] text-[#064968]",
  due: "border-[#e4f1f7] bg-[#eaf4f8] text-[#174b64]",
  overdue: "border-[#f0d8d6] bg-[#fff5f4] text-[#9d4641]",
};

export function Badge({ variant = "upcoming", className, ...props }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium leading-4", variants[variant] || variants.upcoming, className)} {...props} />;
}
