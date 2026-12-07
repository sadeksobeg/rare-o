export function DossierSeal({
  label,
  orderRef,
}: {
  label: string;
  orderRef: string;
}) {
  const ring = `${label} · ${orderRef} · ${label} · ${orderRef} · `;
  return (
    <svg className="ro-dossier__seal" viewBox="0 0 120 120" role="img" aria-label={label}>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="42" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.7" />
      <text
        x="60"
        y="64"
        textAnchor="middle"
        fontSize="11"
        fill="currentColor"
        fontFamily="ui-serif, serif"
      >
        {orderRef.slice(0, 12)}
      </text>
      <defs>
        <path id="ro-seal-ring" d="M60,60 m-48,0 a48,48 0 1,1 96,0 a48,48 0 1,1 -96,0" />
      </defs>
      <text fontSize="7.5" fill="currentColor" letterSpacing="1">
        <textPath href="#ro-seal-ring" startOffset="0%">
          {ring}
        </textPath>
      </text>
    </svg>
  );
}
