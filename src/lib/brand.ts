export const BRAND = {
  event: "HACKER HOUSE GOA 2026",
  batch: "OCT 2026",
  bounties: "\u20b946.5L",
  hashtag: "#FrameInGoa",
  caption: "Just built my HH Goa 2026 Builder ID \u{1f680} #FrameInGoa",
  studio: "2:47 PM STUDIO",
} as const;

export const C = {
  skyTop: "#0d6c45",
  skyBottom: "#052d1d",
  palmFar: "#074a2f",
  palmMid: "#054a30",
  palmNear: "#04301f",
  palmFront: "#021a11",
  water: "#06361f",
  island: "#0b6042",
  gold: "#f6d928",
  goldDim: "#b09c2c",
  cream: "#f4e8c8",
  magenta: "#d62f73",
  muted: "#bcd3c2",
  label: "#93b39c",
  photoBg: "#09402a",
} as const;

type Bucket = { keys: string[]; titles: string[] };

const BUCKETS: Bucket[] = [
  {
    keys: ["ai", "ml", "llm", "prompt", "gpt", "rag", "agent", "pytorch", "tensorflow", "neural", "vision", "nlp", "diffusion", "claude"],
    titles: ["PROMPT WHISPERER", "MODEL TAMER", "INFERENCE ARCHITECT", "CONTEXT WINDOW GLADIATOR", "HALLUCINATION HUNTER"],
  },
  {
    keys: ["frontend", "front-end", "react", "vue", "svelte", "next", "css", "tailwind", "ui", "ux", "typescript", "javascript", "web"],
    titles: ["PIXEL SURGEON", "HYDRATION SPECIALIST", "LAYOUT SHIFT ABOLITIONIST", "STATE MACHINE MECHANIC", "DARK MODE DEFENDER"],
  },
  {
    keys: ["backend", "back-end", "api", "server", "node", "go", "rust", "java", "django", "postgres", "sql", "redis", "kafka", "microservice"],
    titles: ["LATENCY ASSASSIN", "QUERY OPTIMIST", "MIGRATION SURVIVOR", "UPTIME CUSTODIAN", "RACE CONDITION REFEREE"],
  },
  {
    keys: ["devops", "infra", "cloud", "kubernetes", "k8s", "docker", "aws", "terraform", "ci", "platform", "sre"],
    titles: ["YAML ARCHAEOLOGIST", "COLD START EXORCIST", "ROLLBACK ARTIST", "3AM PAGE RESPONDER"],
  },
  {
    keys: ["hardware", "iot", "embedded", "robotics", "firmware", "arduino", "raspberry", "electronics", "pcb"],
    titles: ["SOLDER SORCERER", "FIRMWARE FOLK HERO", "VOLTAGE DIPLOMAT", "BREADBOARD BOTANIST"],
  },
  {
    keys: ["design", "designer", "figma", "brand", "motion", "illustration", "product design", "graphic"],
    titles: ["KERNING VIGILANTE", "WHITESPACE MAXIMALIST", "FIGMA LAYER ARCHIVIST", "GRID ENFORCER"],
  },
  {
    keys: ["security", "cyber", "pentest", "appsec", "crypto", "blockchain", "solidity", "web3", "zk"],
    titles: ["THREAT MODEL POET", "KEY CUSTODIAN", "AUDIT TRAIL ORACLE", "ZERO TRUST ZEALOT"],
  },
  {
    keys: ["data", "analytics", "pipeline", "spark", "etl", "warehouse", "bi", "pandas"],
    titles: ["PIPELINE PLUMBER", "SCHEMA DIPLOMAT", "NULL VALUE NEGOTIATOR", "DASHBOARD DRUID"],
  },
  {
    keys: ["mobile", "ios", "android", "swift", "kotlin", "flutter", "react native"],
    titles: ["APP STORE SURVIVOR", "GESTURE CHOREOGRAPHER", "BATTERY DRAIN DETECTIVE"],
  },
  {
    keys: ["founder", "pm", "growth", "marketing", "bd", "ops", "student", "generalist"],
    titles: ["SHIP-IT SPECIALIST", "SCOPE CREEP SLAYER", "MERGE CONFLICT SURVIVOR", "DEMO DAY DAREDEVIL", "CHRONIC PROTOTYPER"],
  },
];

const FALLBACK = ["MERGE CONFLICT SURVIVOR", "CHRONIC PROTOTYPER", "SHIP-IT SPECIALIST", "LAST-COMMIT LEGEND"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic so the same inputs always produce the same title. */
export function builderTitle(role: string, name: string): string {
  const r = role.toLowerCase();
  let pool = FALLBACK;
  let best = 0;
  for (const b of BUCKETS) {
    const score = b.keys.reduce((n, k) => (r.includes(k) ? n + k.length : n), 0);
    if (score > best) {
      best = score;
      pool = b.titles;
    }
  }
  return pool[hash(name + role) % pool.length];
}

export function serial(name: string, role: string): string {
  return "HH26-" + String(hash(name + role) % 9000 + 1000);
}
