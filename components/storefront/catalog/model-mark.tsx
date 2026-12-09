/** Model name and number, as a glass badge on the corner opposite the sale badges. */
export function ModelMark({ name, number }: { name: string; number: string }) {
  if (!name && !number) return null;
  return (
    <p className="ro-model-mark pointer-events-none absolute end-3 top-3 z-10 flex max-w-[46%] flex-col items-end gap-1.5">
      {name ? <span className="ro-model-mark__name">{name}</span> : null}
      {number ? (
        <bdi dir="ltr" className="ro-model-mark__no">
          {number}
        </bdi>
      ) : null}
    </p>
  );
}
