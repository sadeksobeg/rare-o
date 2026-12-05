import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const config = {
  plugins: {
    "@tailwindcss/postcss": {},
    // only touches app/storefront.css
    [path.join(here, "scripts/postcss-storefront.cjs")]: {},
  },
};

export default config;
