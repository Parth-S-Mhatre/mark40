import Image from "next/image";
import { cn } from "@/lib/utils";

export function Mark40Icon({ className }: { className?: string }) {
  return (
    <Image
      src="/images/mark40-icon.png"
      alt=""
      width={512}
      height={512}
      aria-hidden="true"
      className={cn("size-8", className)}
    />
  );
}
