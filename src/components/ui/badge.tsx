import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#1D2D4A] text-white",
        gold: "bg-[#C8952A] text-white",
        goldPale: "bg-[#FDF8EF] text-[#1D2D4A] border border-[#E8B44A]/50",
        muted: "bg-[#F0F2F7] text-[#1D2D4A]",
        success: "bg-[#1E8449]/15 text-[#1E8449] border border-[#1E8449]/30",
        warning: "bg-[#F59E0B]/15 text-[#92400E] border border-[#F59E0B]/40",
        danger: "bg-[#C0392B]/15 text-[#C0392B] border border-[#C0392B]/30",
        info: "bg-[#2E4A78]/15 text-[#2E4A78] border border-[#2E4A78]/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
