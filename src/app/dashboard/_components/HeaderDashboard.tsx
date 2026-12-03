// Shared pieces of the dashboard header, so admin, dosen and mahasiswa headers look the same.
import type { LucideIcon } from "lucide-react";

/** Logo plus a two-line title: "Seminar Hub" and the portal name. Never wraps. */
export function HeaderBrand({ portal, onClick }: { portal: string; onClick?: () => void }) {
  return (
    <div
      className={`flex items-center gap-3 min-w-0 ${onClick ? "cursor-pointer" : ""}`}
      onClick={onClick}
    >
      <div className="h-10 w-10 sm:h-12 sm:w-12 bg-white rounded-lg p-1 shadow-inner flex items-center justify-center shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Logo SV IPB"
          className="h-full w-auto object-contain"
          onError={(e) => { e.currentTarget.style.display = "none"; }}
        />
      </div>
      <div className="flex flex-col leading-tight min-w-0">
        <span className="font-bold text-base sm:text-lg tracking-tight whitespace-nowrap">Seminar Hub</span>
        <span className="text-xs text-blue-200 whitespace-nowrap truncate">{portal}</span>
      </div>
    </div>
  );
}

/** Name and detail line shown next to the avatar on wide screens. */
export function HeaderIdentitas({ nama, keterangan }: { nama: string; keterangan?: React.ReactNode }) {
  return (
    <div className="hidden lg:flex flex-col items-end leading-tight min-w-0 max-w-[16rem]">
      <span className="text-sm font-semibold truncate max-w-full">{nama}</span>
      {keterangan && <span className="text-xs text-blue-200 truncate max-w-full">{keterangan}</span>}
    </div>
  );
}

/**
 * Header button: same height, icon size and spacing everywhere.
 * `label` shows from the `labelDari` breakpoint up; below it the button is icon-only (with a tooltip).
 */
export function HeaderTombol({
  ikon: Ikon, label, onClick, aktif = false, bahaya = false, labelDari = "lg", berbingkai = false,
}: {
  ikon: LucideIcon;
  label: string;
  onClick: () => void;
  aktif?: boolean;
  bahaya?: boolean;
  labelDari?: "sm" | "md" | "lg" | "xl";
  berbingkai?: boolean;
}) {
  const tampilLabel = { sm: "hidden sm:inline", md: "hidden md:inline", lg: "hidden lg:inline", xl: "hidden xl:inline" }[labelDari];
  const latar = aktif ? "bg-white/20" : berbingkai ? "bg-white/10 hover:bg-white/20" : "hover:bg-white/10";
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`h-10 min-w-10 px-2.5 flex items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${latar} ${bahaya ? "text-red-300" : "text-white"}`}
    >
      <Ikon size={18} className="shrink-0" />
      <span className={tampilLabel}>{label}</span>
    </button>
  );
}

/** Thin vertical line between the navigation and the account part of the header. */
export function HeaderPemisah() {
  return <div className="hidden sm:block h-8 w-px bg-white/20 mx-1" />;
}
