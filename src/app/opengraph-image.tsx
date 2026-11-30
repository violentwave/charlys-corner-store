import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { site } from "@/lib/site";

export const alt = `${site.name} — custom tees, hats, hoodies and promo products in ${site.city}, ${site.region}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/*
 * ImageResponse (satori) can't read CSS variables, so the brand colors are copied here
 * from src/styles/tokens.css. This file is the ONLY place hard-coded neon hex is allowed.
 */
const TOKENS = {
  bg0: "#0a0a14", // --bg-0
  bg1: "#12121f", // --bg-1
  text1: "#f5f3ff", // --text-1
  text2: "#b8b5d6", // --text-2
  pink: "#ff2e97", // --neon-pink
  cyan: "#00f0ff", // --neon-cyan
  orange: "#ff6b35", // --neon-orange
  yellow: "#ffe14d", // --neon-yellow
  purple: "#b026ff", // --neon-purple
};

const [logo, poppinsBold, poppinsRegular] = await Promise.all([
  readFile(join(process.cwd(), "public/brand/logo.png")),
  readFile(join(process.cwd(), "node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff")),
  readFile(join(process.cwd(), "node_modules/@fontsource/poppins/files/poppins-latin-400-normal.woff")),
]);

export default async function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: TOKENS.bg0,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Sunset horizon behind everything */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, ${TOKENS.bg0} 0%, #1a0a2e 62%, ${TOKENS.pink} 140%)`,
        }}
      />
      {/* Grid floor: converging horizontal lines fake the perspective (satori has no 3D transforms) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 190,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 14,
          paddingBottom: 26,
        }}
      >
        {[92, 78, 62, 46, 30].map((pct, i) => (
          <div
            key={pct}
            style={{
              width: `${pct}%`,
              height: i === 0 ? 4 : 2,
              background: i % 2 === 0 ? `${TOKENS.cyan}66` : `${TOKENS.pink}55`,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 26,
          height: 2,
          background: `${TOKENS.pink}88`,
        }}
      />
      {/* Sun disc with scanline cuts */}
      <div
        style={{
          position: "absolute",
          top: 52,
          right: 96,
          width: 170,
          height: 170,
          borderRadius: 9999,
          background: `linear-gradient(180deg, ${TOKENS.yellow} 0%, ${TOKENS.orange} 46%, ${TOKENS.pink} 92%)`,
          opacity: 0.85,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 52,
          right: 96,
          width: 170,
          height: 170,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-around",
        }}
      >
        {[16, 24, 32, 38].map((h) => (
          <div key={h} style={{ height: h, width: "100%", background: TOKENS.bg0, opacity: 0.55 }} />
        ))}
      </div>

      {/* Logo + headline */}
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 28 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/png;base64,${logo.toString("base64")}`}
          alt=""
          width={132}
          height={88}
          style={{ borderRadius: 12 }}
        />
        <div style={{ display: "flex", color: TOKENS.text1, fontSize: 30, letterSpacing: "0.14em" }}>
          CHARLY&apos;S<span style={{ color: TOKENS.pink }}>{"//"}</span>CS
        </div>
      </div>

      <div
        style={{
          display: "flex",
          color: TOKENS.text1,
          fontSize: 76,
          fontWeight: 700,
          lineHeight: 1.05,
          textAlign: "center",
          letterSpacing: "-0.01em",
        }}
      >
        Custom Tees &amp; Screen Printing
      </div>

      <div style={{ display: "flex", color: TOKENS.text2, fontSize: 34, marginTop: 24 }}>
        {site.city} · {site.areaServed}
      </div>

      <div
        style={{
          display: "flex",
          color: TOKENS.yellow,
          fontSize: 24,
          marginTop: 20,
          fontFamily: "Poppins",
        }}
      >
        &gt; have_a_ruffin_awesome_day
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Poppins", data: poppinsBold, style: "normal", weight: 700 },
        { name: "Poppins", data: poppinsRegular, style: "normal", weight: 400 },
      ],
    },
  );
}
