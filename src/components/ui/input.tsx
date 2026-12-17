import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-lg border border-[#353566] bg-[#1C1C3A] px-3 py-2 text-sm text-[#F5F3FF] transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#F5F3FF] placeholder:text-[#8A88B5] focus-visible:border-[#818CE4] focus-visible:ring-2 focus-visible:ring-[#818CE4]/40 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[#FF8FA3] aria-invalid:ring-2 aria-invalid:ring-[#FF8FA3]/25",
        className
      )}
      {...props}
    />
  )
}

export { Input }
