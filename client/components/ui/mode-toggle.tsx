"use client"

import { useEffect, useState } from "react"
import { MoreHorizontal } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import { SquishSwitch } from "@/components/react-bits/squish-switch"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ModeToggle() {
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  // next-themes only knows the saved/system theme in the browser. Keep the
  // first server and client render identical, then reflect it after hydration.
  const dark = mounted && resolvedTheme === "dark"

  return (
    <div className="flex items-center gap-1">
      <SquishSwitch checked={dark} onChange={(checked) => setTheme(checked ? "dark" : "light")} ariaLabel="Toggle dark mode" />
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label="Theme options" className="size-7 text-muted-foreground" />}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setTheme("light")}>Light</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme("dark")}>Dark</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme("system")}>System</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
