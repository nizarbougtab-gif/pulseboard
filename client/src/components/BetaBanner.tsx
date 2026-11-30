import { AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { BETA_MODE } from "@/lib/features";

export default function BetaBanner() {
  if (!BETA_MODE) return null;

  return (
    <div
      role="status"
      aria-label="Avertissement version bêta"
      className="fixed inset-x-0 top-0 z-[100] flex h-14 items-center justify-center gap-1.5 border-b border-amber-300 bg-amber-100 px-2 text-center text-xs font-semibold leading-tight text-amber-950 shadow-sm sm:h-12 sm:gap-2 sm:px-3 sm:text-sm dark:border-[#61451c] dark:bg-[#332711] dark:text-[#f4bd52]"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="max-w-[calc(100vw-76px)] sm:max-w-none">Version bêta — patients entièrement fictifs uniquement. Ne saisissez aucune donnée d’un patient réel.</span>
      <Link href="/privacy" className="shrink-0 underline underline-offset-2 hover:text-amber-700">
        Règles
      </Link>
    </div>
  );
}
