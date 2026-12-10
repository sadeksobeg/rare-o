/**
 * Client-side export of coupon art: the SVG gets the brand fonts and the logo
 * embedded, then is drawn to a canvas for PNG. Nothing leaves the browser.
 */
const FACES: Array<[family: string, file: string, weight: number]> = [
  ["Amiri", "amiri-400", 400],
  ["Cormorant Garamond", "cormorant-garamond-500", 500],
  ["Cormorant Garamond", "cormorant-garamond-600", 600],
  ["IBM Plex Sans Arabic", "ibm-plex-sans-arabic-400", 400],
  ["IBM Plex Sans Arabic", "ibm-plex-sans-arabic-500", 500],
  ["IBM Plex Sans Arabic", "ibm-plex-sans-arabic-600", 600],
  ["Source Sans 3", "source-sans-3-400", 400],
  ["Source Sans 3", "source-sans-3-600", 600],
  ["Source Sans 3", "source-sans-3-700", 700],
];

let fontCache: Promise<string> | null = null;

async function toDataUrl(url: string, mime: string): Promise<string> {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return `data:${mime};base64,${btoa(bin)}`;
}

function fontCss(): Promise<string> {
  fontCache ??= Promise.all(
    FACES.map(async ([family, file, weight]) => {
      const src = await toDataUrl(`/fonts/${file}.woff2`, "font/woff2");
      return `@font-face{font-family:'${family}';font-weight:${weight};src:url(${src}) format('woff2');}`;
    })
  ).then((parts) => parts.join(""));
  return fontCache;
}

/** Self-contained SVG text: fonts and images inlined, CSS variables removed. */
export async function standaloneSvg(svg: SVGSVGElement): Promise<string> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  for (const img of Array.from(clone.querySelectorAll("image"))) {
    const href = img.getAttribute("href");
    if (href && !href.startsWith("data:")) img.setAttribute("href", await toDataUrl(href, href.endsWith(".svg") ? "image/svg+xml" : "image/png"));
  }
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await fontCss();
  clone.insertBefore(style, clone.firstChild);
  clone.removeAttribute("class");
  return new XMLSerializer().serializeToString(clone).replace(/var\(--font-[a-z-]+\),\s*/g, "");
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function downloadSvg(svg: SVGSVGElement, name: string) {
  download(new Blob([await standaloneSvg(svg)], { type: "image/svg+xml" }), `${name}.svg`);
}

export async function downloadPng(svg: SVGSVGElement, name: string, width: number, height: number) {
  const text = await standaloneSvg(svg);
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("render"));
      img.src = url;
    });
    // Give embedded fonts one frame to settle before drawing.
    await new Promise((r) => setTimeout(r, 120));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (blob) download(blob, `${name}.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}
