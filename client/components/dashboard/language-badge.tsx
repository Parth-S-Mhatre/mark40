import { Badge } from "@/components/ui/badge";

export function LanguageBadge({ language }: { language: string | null }) {
  if (!language) {
    return <span className="text-xs text-[#868890]">Language not specified</span>;
  }

  return (
    <Badge variant="outline" className="border-black/[0.08] bg-black/[0.025] text-[#4b4c50]">
      <span aria-hidden="true" className="size-2 rounded-full bg-blue-500" />
      {language}
    </Badge>
  );
}
