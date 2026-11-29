import { cn } from "@/lib/utils";

export function Mark40Icon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
      {...props}
    >
      <rect width="32" height="32" rx="8" fill="#050505" />
      <text
        x="50%"
        y="51%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill="#fff"
        fontSize="9"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
        letterSpacing="-.35"
      >
        M40
      </text>
    </svg>
  );
}
