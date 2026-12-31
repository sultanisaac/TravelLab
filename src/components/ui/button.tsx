import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8952A] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer min-h-[44px]",
  {
    variants: {
      variant: {
        default: "bg-[#1D2D4A] text-white hover:bg-[#253A5E] active:bg-[#121E32] shadow-sm",
        gold: "bg-[#C8952A] text-white hover:bg-[#B28322] active:bg-[#9C711B] shadow-sm cta-shimmer",
        outline: "border border-[#DDE3EF] bg-white text-[#1D2D4A] hover:bg-[#F7F8FC]",
        ghost: "text-[#1D2D4A] hover:bg-[#F0F2F7]",
        danger: "bg-[#C0392B] text-white hover:bg-[#A93226]",
        success: "bg-[#1E8449] text-white hover:bg-[#196F3D]",
        link: "text-[#2E4A78] underline-offset-4 hover:underline min-h-0",
      },
      size: {
        default: "px-5 py-2.5",
        sm: "min-h-[36px] rounded-lg px-3 text-xs",
        lg: "min-h-[48px] px-7 py-3 text-base",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";
