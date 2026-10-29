import { cn } from "@/lib/cn";

/**
 * Hand-drawn SVG illustrations used as placeholders until the bakery uploads
 * real photography. They are decorative and never presented as product photos.
 */

export type ArtKind = "cake" | "cupcake" | "cookie" | "bread" | "gift" | "dessert" | "pastry" | "seasonal";

const C = {
  cream: "#F3E6D3",
  blush: "#F6DCCF",
  sage: "#78866B",
  sageLight: "#C9D1BF",
  forest: "#354B3A",
  terracotta: "#C96D4A",
  terracottaDeep: "#A9532F",
  chocolate: "#6B4433",
  golden: "#DDB07D",
  goldenDeep: "#B9864F",
  line: "#D8CCBB",
  white: "#FFFDF9",
  flame: "#E9B44C",
};

export const artTints: Record<ArtKind, string> = {
  cake: "bg-[#F4ECE1]",
  cupcake: "bg-[#EEF1EA]",
  cookie: "bg-[#F6EADF]",
  bread: "bg-[#F3EBDD]",
  gift: "bg-[#EDF0E8]",
  dessert: "bg-[#F7ECE6]",
  pastry: "bg-[#F5EDE0]",
  seasonal: "bg-[#EEF0E9]",
};

/** Chooses an illustration from a category slug or name. */
export function artKindFor(categoryHint: string): ArtKind {
  const hint = categoryHint.toLowerCase();
  if (hint.includes("cupcake")) return "cupcake";
  if (hint.includes("pastr")) return "pastry";
  if (hint.includes("cookie") || hint.includes("brownie")) return "cookie";
  if (hint.includes("bread") || hint.includes("savour")) return "bread";
  if (hint.includes("hamper") || hint.includes("gift")) return "gift";
  if (hint.includes("dessert")) return "dessert";
  if (hint.includes("season") || hint.includes("festive")) return "seasonal";
  return "cake";
}

function Cake() {
  return (
    <>
      <ellipse cx="120" cy="176" rx="88" ry="9" fill={C.line} />
      <rect x="112" y="164" width="16" height="12" fill={C.line} />
      <ellipse cx="120" cy="164" rx="80" ry="8" fill={C.white} stroke={C.line} strokeWidth="2" />
      <rect x="52" y="106" width="136" height="56" rx="10" fill={C.cream} />
      <path
        d="M52 116c0-6 4-10 10-10h116c6 0 10 4 10 10v4c-4 8-10 8-13 0-3 10-11 10-14 0-3 12-12 12-15 0-3 9-11 9-14 0-3 12-12 12-15 0-3 9-11 9-14 0-3 12-12 12-15 0-3 9-11 9-14 0-3 10-10 10-12 0z"
        fill={C.chocolate}
      />
      {[66, 86, 106, 126, 146, 166].map((x) => (
        <circle key={x} cx={x + 4} cy="152" r="3.5" fill={C.white} />
      ))}
      <rect x="78" y="62" width="84" height="46" rx="9" fill={C.blush} />
      <path d="M78 76h84" stroke={C.white} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      <path d="M78 94h84" stroke={C.sageLight} strokeWidth="3" strokeLinecap="round" />
      <circle cx="96" cy="58" r="7" fill={C.terracotta} />
      <circle cx="144" cy="58" r="7" fill={C.terracotta} />
      <path d="M108 60c4-6 8-6 12 0 4-6 8-6 12 0" stroke={C.sage} strokeWidth="5" strokeLinecap="round" fill="none" />
      <rect x="116" y="28" width="8" height="28" rx="3" fill={C.terracottaDeep} />
      <path d="M120 10c6 7 7 12 0 16-7-4-6-9 0-16z" fill={C.flame} />
    </>
  );
}

function Cupcake() {
  return (
    <>
      <ellipse cx="120" cy="178" rx="64" ry="7" fill={C.line} />
      <path d="M68 112h104l-14 62H82z" fill={C.sage} />
      {[84, 100, 116, 132, 148].map((x) => (
        <path key={x} d={`M${x + 4} 114l-3 58`} stroke={C.sageLight} strokeWidth="3" strokeLinecap="round" />
      ))}
      <ellipse cx="120" cy="108" rx="60" ry="17" fill={C.blush} />
      <ellipse cx="120" cy="90" rx="47" ry="16" fill={C.blush} />
      <ellipse cx="120" cy="90" rx="47" ry="16" fill={C.white} opacity="0.25" />
      <ellipse cx="120" cy="73" rx="33" ry="14" fill={C.blush} />
      <ellipse cx="122" cy="60" rx="17" ry="10" fill={C.blush} />
      <path d="M90 104c10 6 50 6 60 0" stroke={C.white} strokeWidth="3" strokeLinecap="round" opacity="0.8" fill="none" />
      <circle cx="122" cy="44" r="10" fill={C.terracotta} />
      <path d="M124 35c2-8 8-12 14-12" stroke={C.forest} strokeWidth="3" strokeLinecap="round" fill="none" />
      {[
        [96, 84],
        [146, 96],
        [108, 66],
        [138, 76],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="7" height="3" rx="1.5" fill={C.sage} transform={`rotate(30 ${x} ${y})`} />
      ))}
    </>
  );
}

function Cookie() {
  return (
    <>
      <ellipse cx="128" cy="174" rx="78" ry="8" fill={C.line} />
      <circle cx="160" cy="108" r="48" fill={C.goldenDeep} />
      <circle cx="160" cy="108" r="44" fill={C.golden} />
      <circle cx="104" cy="112" r="60" fill={C.goldenDeep} />
      <circle cx="104" cy="112" r="56" fill={C.golden} />
      {[
        [80, 92, 9],
        [118, 84, 8],
        [96, 128, 10],
        [132, 120, 8],
        [74, 124, 6],
        [110, 152, 7],
        [178, 96, 7],
        [172, 128, 6],
      ].map(([x, y, r]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x - r} ${y}q${r} -${r * 1.4} ${r * 2} 0q-${r} ${r * 1.2} -${r * 2} 0z`}
          fill={C.chocolate}
        />
      ))}
      <path d="M62 96c6-14 18-24 32-28" stroke={C.cream} strokeWidth="4" strokeLinecap="round" opacity="0.6" fill="none" />
    </>
  );
}

function Bread() {
  return (
    <>
      <ellipse cx="120" cy="170" rx="90" ry="8" fill={C.line} />
      <path d="M44 156c0-52 36-86 76-86s76 34 76 86z" fill={C.goldenDeep} />
      <path d="M50 152c0-46 32-76 70-76s70 30 70 76z" fill={C.golden} />
      {[78, 104, 130, 156].map((x) => (
        <path key={x} d={`M${x} 104c8 6 14 12 18 22`} stroke={C.cream} strokeWidth="6" strokeLinecap="round" fill="none" />
      ))}
      <rect x="40" y="152" width="160" height="12" rx="6" fill={C.goldenDeep} />
      <path d="M196 70c-10 6-16 18-18 30" stroke={C.sage} strokeWidth="3" strokeLinecap="round" fill="none" />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={192 - i * 5} cy={78 + i * 9} rx="6" ry="3.5" fill={C.sage} transform={`rotate(-40 ${192 - i * 5} ${78 + i * 9})`} />
      ))}
    </>
  );
}

function Gift() {
  return (
    <>
      <ellipse cx="120" cy="176" rx="76" ry="7" fill={C.line} />
      <rect x="62" y="98" width="116" height="74" rx="8" fill={C.sage} />
      <rect x="54" y="80" width="132" height="24" rx="7" fill={C.forest} />
      <rect x="110" y="80" width="20" height="92" fill={C.terracotta} />
      <path d="M120 80c-20-22-46-20-42-4 3 10 26 8 42 4z" fill={C.terracotta} />
      <path d="M120 80c20-22 46-20 42-4-3 10-26 8-42 4z" fill={C.terracottaDeep} />
      <circle cx="120" cy="80" r="8" fill={C.terracottaDeep} />
      <path d="M74 120h20M74 132h12" stroke={C.sageLight} strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

function Dessert() {
  return (
    <>
      <ellipse cx="120" cy="176" rx="60" ry="7" fill={C.line} />
      <rect x="80" y="60" width="80" height="112" rx="16" fill={C.white} stroke={C.line} strokeWidth="3" />
      <rect x="84" y="138" width="72" height="30" rx="10" fill={C.chocolate} />
      <rect x="84" y="116" width="72" height="24" fill={C.cream} />
      <rect x="84" y="98" width="72" height="20" fill={C.golden} />
      <rect x="84" y="80" width="72" height="20" fill={C.cream} />
      <path d="M84 84c12-8 24 4 36-2s24 4 36-2" stroke={C.chocolate} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.8" />
      <rect x="76" y="50" width="88" height="14" rx="5" fill={C.sage} />
      <path d="M150 40l18-30" stroke={C.forest} strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="148" cy="46" rx="7" ry="10" fill={C.forest} transform="rotate(30 148 46)" />
    </>
  );
}

function Pastry() {
  return (
    <>
      <ellipse cx="120" cy="164" rx="86" ry="8" fill={C.line} />
      <path d="M40 138c20-58 60-84 80-84s60 26 80 84c-26-14-54-20-80-20s-54 6-80 20z" fill={C.goldenDeep} />
      <path d="M50 132c18-48 52-70 70-70s52 22 70 70c-22-10-46-16-70-16s-48 6-70 16z" fill={C.golden} />
      {[86, 106, 134, 154].map((x, i) => (
        <path
          key={x}
          d={`M${x} ${70 + Math.abs(1.5 - i) * 10}c${i < 2 ? -6 : 6} 18 ${i < 2 ? -6 : 6} 34 0 48`}
          stroke={C.goldenDeep}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <path d="M100 74c8-6 32-6 40 0" stroke={C.cream} strokeWidth="4" strokeLinecap="round" opacity="0.7" fill="none" />
    </>
  );
}

function Seasonal() {
  return (
    <>
      <ellipse cx="120" cy="174" rx="72" ry="7" fill={C.line} />
      <path
        d="M120 34l18 40 44 4-33 29 10 43-39-22-39 22 10-43-33-29 44-4z"
        fill={C.golden}
        stroke={C.goldenDeep}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M120 54l12 27 29 3-22 19 7 28-26-15-26 15 7-28-22-19 29-3z"
        fill="none"
        stroke={C.white}
        strokeWidth="3"
        strokeLinejoin="round"
        strokeDasharray="2 6"
        strokeLinecap="round"
      />
      <circle cx="120" cy="104" r="7" fill={C.terracotta} />
      <path d="M40 60c10 4 16 12 18 22M200 60c-10 4-16 12-18 22" stroke={C.sage} strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="40" cy="58" r="5" fill={C.terracotta} />
      <circle cx="200" cy="58" r="5" fill={C.terracotta} />
    </>
  );
}

const drawings: Record<ArtKind, () => React.JSX.Element> = {
  cake: Cake,
  cupcake: Cupcake,
  cookie: Cookie,
  bread: Bread,
  gift: Gift,
  dessert: Dessert,
  pastry: Pastry,
  seasonal: Seasonal,
};

export function BakeryArt({ kind, className, title }: { kind: ArtKind; className?: string; title?: string }) {
  const Drawing = drawings[kind];
  return (
    <svg
      viewBox="0 0 240 200"
      className={cn("h-auto w-full", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <Drawing />
    </svg>
  );
}
