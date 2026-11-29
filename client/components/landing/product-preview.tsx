import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  FileCode2,
  FileText,
  Folder,
  GitBranch,
  MessageSquareText,
  Send,
} from "lucide-react";

import { Mark40Icon } from "@/components/icons/mark40-icon";

export function ProductPreview() {
  return (
    <div className="ios-glass-hover overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_22px_65px_rgba(24,39,75,0.12)]">
      <div className="flex h-12 items-center justify-between border-b border-slate-200 px-4">
        <div className="flex items-center gap-2.5"><Mark40Icon className="size-6" /><span className="text-xs font-semibold text-slate-800">Mark40</span><span className="hidden h-4 w-px bg-slate-200 sm:block" /><span className="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:inline-flex"><span className="size-1.5 rounded-full bg-emerald-500" />Sample project</span></div>
        <button type="button" className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-700"><GitBranch className="size-3" />mark40/web<ChevronDown className="size-3" /></button>
      </div>

      <div className="grid min-h-[350px] grid-cols-1 sm:grid-cols-[178px_minmax(0,1fr)]">
        <aside className="hidden border-r border-slate-200 bg-slate-50/80 p-3 sm:block">
          <p className="mb-3 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Files</p>
          <div className="space-y-2 text-[11px] text-slate-600">
            <div className="flex items-center gap-1.5 font-medium text-slate-700"><ChevronDown className="size-3" /><Folder className="size-3 text-blue-500" />src</div>
            <div className="ml-3 flex items-center gap-1.5"><ChevronDown className="size-3" /><Folder className="size-3 text-blue-500" />api</div>
            <div className="ml-8 flex items-center gap-1.5 rounded bg-blue-50 px-1.5 py-1 text-blue-700"><FileCode2 className="size-3" />auth.ts</div>
            <div className="ml-3 flex items-center gap-1.5"><ChevronRight className="size-3" /><Folder className="size-3 text-blue-500" />services</div>
            <div className="ml-3 flex items-center gap-1.5"><ChevronRight className="size-3" /><Folder className="size-3 text-blue-500" />components</div>
            <div className="flex items-center gap-1.5"><FileText className="size-3 text-slate-400" />README.md</div>
          </div>
          <div className="mt-7 rounded-lg border border-slate-200 bg-white p-2.5">
            <p className="flex items-center gap-1.5 text-[10px] font-medium text-slate-700"><Check className="size-3 text-emerald-600" />Index ready</p>
            <p className="mt-1 text-[10px] text-slate-500">Sources available for answers</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col p-3 sm:p-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><MessageSquareText className="size-3.5 text-blue-600" /><span className="text-[11px] font-medium text-slate-700">Ask about this repository</span><span className="ml-auto flex items-center gap-1 text-[10px] text-slate-400"><CircleDot className="size-2.5 text-emerald-500" />Preview</span></div>
          <div className="mt-4 flex justify-end"><p className="max-w-[90%] rounded-xl rounded-tr-sm bg-slate-100 px-3 py-2.5 text-[11px] leading-5 text-slate-700">Where is authentication handled in this project?</p></div>
          <div className="mt-3 rounded-xl border border-slate-200 p-3 sm:p-3.5">
            <div className="flex items-center gap-2"><Mark40Icon className="size-5" /><span className="text-[11px] font-semibold text-slate-800">Mark40</span></div>
            <p className="mt-2 text-[11px] leading-5 text-slate-600">The sign-in flow starts in the API auth handler, then checks the session before protected requests continue.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-600"><FileCode2 className="size-3 text-blue-600" />src/api/auth.ts <span className="text-slate-400">L18–42</span></span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-600"><FileCode2 className="size-3 text-blue-600" />src/services/session.ts <span className="text-slate-400">L7–29</span></span>
            </div>
          </div>
          <div className="mt-auto flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[10px] text-slate-400 shadow-sm"><span className="flex-1">Ask a question about your code…</span><span className="grid size-7 place-items-center rounded-md bg-slate-900 text-white"><Send className="size-3.5" /></span></div>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[10px] text-slate-500"><span>Illustrative interface preview</span><span className="inline-flex items-center gap-1">Explore sources <ArrowUpRight className="size-3" /></span></div>
    </div>
  );
}

export function AnswerPreview() {
  return (
    <div className="ios-glass-hover rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_16px_45px_rgba(24,39,75,0.08)] sm:p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5"><Mark40Icon className="size-7" /><div><p className="text-xs font-semibold text-slate-800">Sample project</p><p className="text-[10px] text-slate-500">Repository conversation</p></div></div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">Indexed</span>
      </div>
      <div className="ml-auto mt-5 max-w-[90%] rounded-xl rounded-tr-sm bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-700">Where is authentication handled in this project?</div>
      <div className="mt-4 flex gap-3">
        <Mark40Icon className="mt-0.5 size-6 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-800">Mark40</p>
          <p className="mt-1.5 text-xs leading-6 text-slate-600">Authentication is handled in two steps. The API handler begins the GitHub sign-in flow, and the session service validates the user before protected routes continue.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="#preview" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"><FileCode2 className="size-3.5 text-blue-600" />src/api/auth.ts <span className="text-slate-400">L18–42</span></a>
            <a href="#preview" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"><FileCode2 className="size-3.5 text-blue-600" />src/services/session.ts <span className="text-slate-400">L7–29</span></a>
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs text-slate-400"><span className="flex-1">Ask a follow-up…</span><Send className="size-4 text-slate-500" /></div>
      <p className="mt-3 text-[10px] text-slate-400">Illustrative response and source paths</p>
    </div>
  );
}
