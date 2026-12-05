import Link from "next/link";
import { href } from "@/lib/href";
import { getRequestDictionary } from "@/lib/i18n/server";

/** A piece or offer that is not here (any more): stay in the house, offer the way on. */
export default async function StorefrontNotFound() {
  const { dict, locale } = await getRequestDictionary();
  return (
    <section className="ro-404 ro-story-dark ro-bleed" data-folio-band>
      <meta name="robots" content="noindex, nofollow" />
      <p className="ro-404__n" aria-hidden>
        <bdi dir="ltr">404</bdi>
      </p>
      <span className="ro-404__string" aria-hidden />
      <h1 className="ro-404__t">{dict.common.errorNotFound}</h1>
      <p className="ro-404__b">{dict.common.errorBody}</p>
      <p className="ro-404__a">
        <Link href={href("/catalog", locale)} className="ro-404__go">
          {dict.nav.catalog}
        </Link>
        <Link href={href("/contact", locale)} className="ro-404__alt">
          {dict.nav.contact}
        </Link>
      </p>
    </section>
  );
}
