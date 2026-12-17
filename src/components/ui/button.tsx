import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out outline-none select-none focus-visible:ring-2 focus-visible:ring-[#818CE4]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B1A] active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[#FF8FA3] aria-invalid:ring-2 aria-invalid:ring-[#FF8FA3]/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-[#1F2B8F] text-[#F5F3FF] hover:bg-[#172069]",
        outline:
          "border-[#5C5C94] bg-transparent text-[#F5F3FF] hover:bg-[#272750] aria-expanded:bg-[#272750]",
        secondary:
          "bg-[#1C1C3A] text-[#F5F3FF] hover:bg-[#272750] aria-expanded:bg-[#272750]",
        ghost:
          "text-[#F5F3FF] hover:bg-[#272750] aria-expanded:bg-[#272750]",
        destructive:
          "border-[#FF5C7A] bg-transparent text-[#FF8FA3] hover:bg-[#3A1020] focus-visible:ring-[#FF8FA3]/70",
        link: "min-h-11 px-1 text-[#818CE4] underline decoration-[#818CE4]/50 underline-offset-4 hover:decoration-[#818CE4]",
      },
      size: {
        default: "h-11 gap-2 px-5",
        xs: "h-8 gap-1 rounded-md px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 rounded-lg px-3.5 text-sm [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-6",
        icon: "size-11",
        "icon-xs": "size-8 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 rounded-lg",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
