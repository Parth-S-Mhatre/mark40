import Image from "next/image";
import { cn } from "@/lib/utils";

export function Mark40Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/images/mark40-logo.png"
      alt="Mark40"
      width={750}
      height={300}
      priority
      className={cn("h-auto w-32 object-contain", className)}
    />
  );
}
