import type { ReactNode } from "react";

function Star({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 2.2 13.4 8.1 19 7l-4.2 4.2L17.5 17 12 14.2 6.5 17l2.7-5.8L5 7l5.6 1.1z"
      />
    </svg>
  );
}

export function DossierPaper({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`ro-dossier-paper ${className}`.trim()}>
      <Star className="ro-dossier-paper__star ro-dossier-paper__star--tl" />
      <Star className="ro-dossier-paper__star ro-dossier-paper__star--tr" />
      <Star className="ro-dossier-paper__star ro-dossier-paper__star--bl" />
      <Star className="ro-dossier-paper__star ro-dossier-paper__star--br" />
      {children}
    </div>
  );
}
