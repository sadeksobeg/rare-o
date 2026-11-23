/** Every storefront page opens on a dark stage, so waiting does too: no white flash. */
export default function StorefrontLoading() {
  return (
    <div className="ro-stage-load" aria-busy="true">
      <span className="ro-stage-load__string" aria-hidden />
    </div>
  );
}
