import type { Founder, Startup, UserProfile } from "@/lib/types";

export type OverlapKind = "college" | "company" | "interest" | "city";

export interface MatchOverlap {
  kind: OverlapKind;
  label: string;
  points: number;
  clause: string;
}

export interface FounderMatch {
  founder: Founder;
  startup: Startup;
  score: number;
  overlaps: MatchOverlap[];
  reason: string;
}

export interface FounderWithStartupRow extends Founder {
  startups: Startup;
}

const SCORE_WEIGHTS: Record<OverlapKind, number> = {
  college: 3,
  company: 3,
  interest: 2,
  city: 1,
};

const COLLEGE_ALIASES: Record<string, { key: string; label: string }> = {
  "iit bombay": { key: "iit bombay", label: "IIT Bombay" },
  "iit b": { key: "iit bombay", label: "IIT Bombay" },
  iitb: { key: "iit bombay", label: "IIT Bombay" },
  "indian institute of technology bombay": { key: "iit bombay", label: "IIT Bombay" },

  "iit delhi": { key: "iit delhi", label: "IIT Delhi" },
  "iit d": { key: "iit delhi", label: "IIT Delhi" },
  iitd: { key: "iit delhi", label: "IIT Delhi" },
  "indian institute of technology delhi": { key: "iit delhi", label: "IIT Delhi" },

  "iit madras": { key: "iit madras", label: "IIT Madras" },
  "iit m": { key: "iit madras", label: "IIT Madras" },
  iitm: { key: "iit madras", label: "IIT Madras" },
  "indian institute of technology madras": { key: "iit madras", label: "IIT Madras" },

  "iit kharagpur": { key: "iit kharagpur", label: "IIT Kharagpur" },
  "iit kgp": { key: "iit kharagpur", label: "IIT Kharagpur" },
  iitkgp: { key: "iit kharagpur", label: "IIT Kharagpur" },
  "indian institute of technology kharagpur": { key: "iit kharagpur", label: "IIT Kharagpur" },

  "iit kanpur": { key: "iit kanpur", label: "IIT Kanpur" },
  "iit k": { key: "iit kanpur", label: "IIT Kanpur" },
  iitk: { key: "iit kanpur", label: "IIT Kanpur" },
  "indian institute of technology kanpur": { key: "iit kanpur", label: "IIT Kanpur" },

  "iit roorkee": { key: "iit roorkee", label: "IIT Roorkee" },
  "iit r": { key: "iit roorkee", label: "IIT Roorkee" },
  iitr: { key: "iit roorkee", label: "IIT Roorkee" },
  "indian institute of technology roorkee": { key: "iit roorkee", label: "IIT Roorkee" },

  "iit guwahati": { key: "iit guwahati", label: "IIT Guwahati" },
  "iit g": { key: "iit guwahati", label: "IIT Guwahati" },
  iitg: { key: "iit guwahati", label: "IIT Guwahati" },

  "iit hyderabad": { key: "iit hyderabad", label: "IIT Hyderabad" },
  "iit h": { key: "iit hyderabad", label: "IIT Hyderabad" },

  "nit warangal": { key: "nit warangal", label: "NIT Warangal" },
  "nit w": { key: "nit warangal", label: "NIT Warangal" },
  nitw: { key: "nit warangal", label: "NIT Warangal" },
  "national institute of technology warangal": { key: "nit warangal", label: "NIT Warangal" },

  "nit trichy": { key: "nit trichy", label: "NIT Trichy" },
  "nit tiruchirappalli": { key: "nit trichy", label: "NIT Trichy" },
  "national institute of technology tiruchirappalli": { key: "nit trichy", label: "NIT Trichy" },

  "nit surathkal": { key: "nit surathkal", label: "NIT Surathkal" },
  nitk: { key: "nit surathkal", label: "NIT Surathkal" },
  "national institute of technology karnataka": { key: "nit surathkal", label: "NIT Surathkal" },

  "bits pilani": { key: "bits pilani", label: "BITS Pilani" },
  "birla institute of technology and science": { key: "bits pilani", label: "BITS Pilani" },
  "birla institute of technology science": { key: "bits pilani", label: "BITS Pilani" },

  "iiit hyderabad": { key: "iiit hyderabad", label: "IIIT Hyderabad" },
  "iiit h": { key: "iiit hyderabad", label: "IIIT Hyderabad" },
  iiith: { key: "iiit hyderabad", label: "IIIT Hyderabad" },
  "international institute of information technology hyderabad": {
    key: "iiit hyderabad",
    label: "IIIT Hyderabad",
  },

  "iim bangalore": { key: "iim bangalore", label: "IIM Bangalore" },
  "iim b": { key: "iim bangalore", label: "IIM Bangalore" },
  iimb: { key: "iim bangalore", label: "IIM Bangalore" },

  "iim lucknow": { key: "iim lucknow", label: "IIM Lucknow" },
  "iim l": { key: "iim lucknow", label: "IIM Lucknow" },
  iiml: { key: "iim lucknow", label: "IIM Lucknow" },

  "iim ahmedabad": { key: "iim ahmedabad", label: "IIM Ahmedabad" },
  "iim a": { key: "iim ahmedabad", label: "IIM Ahmedabad" },
  iima: { key: "iim ahmedabad", label: "IIM Ahmedabad" },

  xlri: { key: "xlri", label: "XLRI Jamshedpur" },
  "xlri jamshedpur": { key: "xlri", label: "XLRI Jamshedpur" },

  isb: { key: "isb", label: "ISB" },
  "indian school of business": { key: "isb", label: "ISB" },

  "nsit delhi": { key: "nsit delhi", label: "NSIT Delhi" },
  nsit: { key: "nsit delhi", label: "NSIT Delhi" },
  nsut: { key: "nsit delhi", label: "NSIT Delhi" },

  "pes university": { key: "pes university", label: "PES University" },
  pesu: { key: "pes university", label: "PES University" },
  pesit: { key: "pes university", label: "PES University" },

  vit: { key: "vit", label: "VIT" },
  "vellore institute of technology": { key: "vit", label: "VIT" },

  "nmims mumbai": { key: "nmims", label: "NMIMS Mumbai" },
  nmims: { key: "nmims", label: "NMIMS Mumbai" },

  "stanford university": { key: "stanford university", label: "Stanford University" },
  "stanford graduate school of business": {
    key: "stanford university",
    label: "Stanford University",
  },

  "uc berkeley": { key: "uc berkeley", label: "UC Berkeley" },
  "uc berkeley haas": { key: "uc berkeley", label: "UC Berkeley" },
  "university of california berkeley": { key: "uc berkeley", label: "UC Berkeley" },

  "columbia university": { key: "columbia university", label: "Columbia University" },
  "columbia engineering": { key: "columbia university", label: "Columbia University" },

  "carnegie mellon university": {
    key: "carnegie mellon university",
    label: "Carnegie Mellon University",
  },
  cmu: { key: "carnegie mellon university", label: "Carnegie Mellon University" },
};

const COMPANY_ALIASES: Record<string, { key: string; label: string }> = {
  meta: { key: "meta", label: "Meta" },
  facebook: { key: "meta", label: "Meta" },
  "tata consultancy services": {
    key: "tcs",
    label: "Tata Consultancy Services",
  },
  tcs: { key: "tcs", label: "Tata Consultancy Services" },
  "ernst young ey": { key: "ey", label: "Ernst & Young (EY)" },
  "ernst young": { key: "ey", label: "Ernst & Young (EY)" },
  ey: { key: "ey", label: "Ernst & Young (EY)" },
  "j p morgan": { key: "jpmorgan", label: "J.P. Morgan" },
  "jp morgan": { key: "jpmorgan", label: "J.P. Morgan" },
  jpmorgan: { key: "jpmorgan", label: "J.P. Morgan" },
  zoho: { key: "zoho", label: "Zoho" },
  adventnet: { key: "zoho", label: "Zoho" },
  freshworks: { key: "freshworks", label: "Freshworks" },
  freshdesk: { key: "freshworks", label: "Freshworks" },
  "uidai aadhaar": { key: "uidai", label: "UIDAI (Aadhaar)" },
  uidai: { key: "uidai", label: "UIDAI (Aadhaar)" },
  aadhaar: { key: "uidai", label: "UIDAI (Aadhaar)" },
  roadrunnr: { key: "roadrunnr", label: "Roadrunnr" },
  runnr: { key: "roadrunnr", label: "Roadrunnr" },
  "payu india": { key: "payu", label: "PayU India" },
  payu: { key: "payu", label: "PayU India" },
  "mckinsey company": { key: "mckinsey", label: "McKinsey & Company" },
  mckinsey: { key: "mckinsey", label: "McKinsey & Company" },
  "itc limited": { key: "itc", label: "ITC Limited" },
  "itc ltd": { key: "itc", label: "ITC Limited" },
  itc: { key: "itc", label: "ITC Limited" },
  scaler: { key: "scaler", label: "Scaler" },
  interviewbit: { key: "scaler", label: "Scaler" },
  walmartlabs: { key: "walmartlabs", label: "WalmartLabs" },
  "walmart labs": { key: "walmartlabs", label: "WalmartLabs" },
  "samsung electronics": { key: "samsung", label: "Samsung Electronics" },
  samsung: { key: "samsung", label: "Samsung Electronics" },
  "microsoft research": { key: "microsoft", label: "Microsoft" },
  microsoft: { key: "microsoft", label: "Microsoft" },
  "ibm research": { key: "ibm", label: "IBM" },
  ibm: { key: "ibm", label: "IBM" },
  "icici bank": { key: "icici", label: "ICICI Bank" },
  icici: { key: "icici", label: "ICICI Bank" },
  cognizant: { key: "cognizant", label: "Cognizant" },
  cts: { key: "cognizant", label: "Cognizant" },
  "netmagic solutions": { key: "netmagic", label: "Netmagic Solutions" },
  netmagic: { key: "netmagic", label: "Netmagic Solutions" },
};

const CITY_ALIASES: Record<string, { key: string; label: string }> = {
  bengaluru: { key: "bengaluru", label: "Bengaluru" },
  bangalore: { key: "bengaluru", label: "Bengaluru" },
  blr: { key: "bengaluru", label: "Bengaluru" },
  mumbai: { key: "mumbai", label: "Mumbai" },
  "navi mumbai": { key: "mumbai", label: "Mumbai" },
  chennai: { key: "chennai", label: "Chennai" },
  hyderabad: { key: "hyderabad", label: "Hyderabad" },
  pune: { key: "pune", label: "Pune" },
  gurugram: { key: "delhi ncr", label: "Gurugram / Delhi NCR" },
  gurgaon: { key: "delhi ncr", label: "Gurugram / Delhi NCR" },
  "delhi ncr": { key: "delhi ncr", label: "Delhi NCR" },
  "new delhi": { key: "delhi ncr", label: "Delhi NCR" },
  delhi: { key: "delhi ncr", label: "Delhi NCR" },
  noida: { key: "delhi ncr", label: "Delhi NCR" },
};

const TOPIC_ALIASES: Record<string, { key: string; label: string }> = {
  ai: { key: "ai", label: "AI" },
  "artificial intelligence": { key: "ai", label: "AI" },
  "generative ai": { key: "ai", label: "AI" },
  genai: { key: "ai", label: "AI" },
  llm: { key: "ai", label: "AI" },
  llms: { key: "ai", label: "AI" },
  "indian language ai": { key: "ai", label: "AI" },
  "open source ai": { key: "ai", label: "AI" },
  "applied ml": { key: "ai", label: "AI" },
  "machine learning": { key: "ai", label: "AI" },

  "ai infrastructure": { key: "ai infrastructure", label: "AI Infrastructure" },
  mlops: { key: "ai infrastructure", label: "AI Infrastructure" },
  "llm deployment": { key: "ai infrastructure", label: "AI Infrastructure" },
  "ml infrastructure": { key: "ai infrastructure", label: "AI Infrastructure" },
  "ai cloud": { key: "ai infrastructure", label: "AI Cloud & Infrastructure" },
  "ai cloud infrastructure": {
    key: "ai infrastructure",
    label: "AI Cloud & Infrastructure",
  },

  "ai agents": { key: "ai agents", label: "AI Agents" },
  "agentic ai": { key: "ai agents", label: "AI Agents" },
  "enterprise ai": { key: "enterprise ai", label: "Enterprise AI" },

  "developer tools": { key: "developer tools", label: "Developer Tools" },
  devtools: { key: "developer tools", label: "Developer Tools" },
  "developer experience": { key: "developer tools", label: "Developer Tools" },
  "developer infrastructure": {
    key: "developer tools",
    label: "Developer Tools",
  },
  "software testing": { key: "developer tools", label: "Developer Tools" },
  "cloud testing": { key: "developer tools", label: "Developer Tools" },
  apis: { key: "apis", label: "APIs" },
  "rest apis": { key: "apis", label: "APIs" },
  graphql: { key: "apis", label: "APIs & GraphQL" },
  "api infrastructure": { key: "apis", label: "APIs" },

  fintech: { key: "fintech", label: "Fintech" },
  "consumer fintech": { key: "fintech", label: "Fintech" },
  "financial services": { key: "fintech", label: "Fintech" },
  payments: { key: "payments", label: "Payments" },
  "payment gateways": { key: "payments", label: "Payments" },
  "digital payments": { key: "payments", label: "Payments" },
  "api banking": { key: "payments", label: "Payments & API Banking" },
  "neo banking": { key: "neo banking", label: "Neo-banking" },
  "retail investing": { key: "wealth", label: "Retail Investing" },
  "wealth management": { key: "wealth", label: "Wealth Management" },
  "wealth investing": { key: "wealth", label: "Wealth & Investing" },
  "micro savings": { key: "wealth", label: "Micro-savings" },

  saas: { key: "saas", label: "SaaS" },
  "b2b saas": { key: "saas", label: "B2B SaaS" },
  "enterprise saas": { key: "saas", label: "Enterprise SaaS" },
  "subscription billing": { key: "saas", label: "SaaS" },

  "security compliance": {
    key: "security compliance",
    label: "Security Compliance",
  },
  "saas security": {
    key: "security compliance",
    label: "Security Compliance",
  },
  "security & compliance": {
    key: "security compliance",
    label: "Security Compliance",
  },

  "e commerce": { key: "e commerce", label: "E-Commerce" },
  ecommerce: { key: "e commerce", label: "E-Commerce" },
  "quick commerce": { key: "quick commerce", label: "Quick Commerce" },

  "electric vehicles": {
    key: "electric vehicles",
    label: "Electric Vehicles",
  },
  "climate ev tech": {
    key: "electric vehicles",
    label: "Climate & EV Tech",
  },
  "ev charging": { key: "electric vehicles", label: "EV Charging" },
  "battery tech": { key: "electric vehicles", label: "Battery Tech" },
  "clean tech": { key: "electric vehicles", label: "Clean Tech" },

  logistics: { key: "logistics", label: "Logistics" },
  "logistics saas": { key: "logistics", label: "Logistics" },
  "supply chain": { key: "supply chain", label: "Supply Chain" },
  "supply chain saas": { key: "supply chain", label: "Supply Chain" },
  "b2b manufacturing": { key: "manufacturing", label: "B2B Manufacturing" },
  "manufacturing tech": { key: "manufacturing", label: "B2B Manufacturing" },

  healthtech: { key: "healthtech", label: "Healthtech" },
  "health tech": { key: "healthtech", label: "Healthtech" },
  wearables: { key: "healthtech", label: "Wearables & Healthtech" },
  "metabolic health": { key: "healthtech", label: "Metabolic Health" },

  spacetech: { key: "spacetech", label: "Spacetech" },
  aerospace: { key: "spacetech", label: "Spacetech & Aerospace" },
  "satellite systems": { key: "spacetech", label: "Spacetech" },

  edtech: { key: "edtech", label: "EdTech" },
  "engineering education": { key: "edtech", label: "EdTech" },

  hrtech: { key: "hrtech", label: "HRTech" },
  "hrtech saas": { key: "hrtech", label: "HRTech" },

  "open source": { key: "open source", label: "Open Source" },
  "product management": { key: "product management", label: "Product Management" },
  "product design": { key: "product design", label: "Product Design" },
  "ui ux design": { key: "product design", label: "Product Design" },
  "distributed systems": {
    key: "distributed systems",
    label: "Distributed Systems",
  },
  "cloud infrastructure": {
    key: "cloud infrastructure",
    label: "Cloud Infrastructure",
  },
};

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function canonicalizeCollege(raw: string): { key: string; label: string } {
  const norm = normalizeText(raw);
  if (!norm) return { key: "", label: "" };
  const aliased = COLLEGE_ALIASES[norm];
  if (aliased) return aliased;
  return { key: norm, label: raw.trim() };
}

function canonicalizeCompany(raw: string): { key: string; label: string } {
  const norm = normalizeText(raw);
  if (!norm) return { key: "", label: "" };
  const aliased = COMPANY_ALIASES[norm];
  if (aliased) return aliased;
  return { key: norm, label: raw.trim() };
}

function canonicalizeCity(raw: string): { key: string; label: string } {
  const norm = normalizeText(raw);
  if (!norm) return { key: "", label: "" };
  const aliased = CITY_ALIASES[norm];
  if (aliased) return aliased;
  return { key: norm, label: raw.trim() };
}

function canonicalizeTopic(raw: string): { key: string; label: string } {
  const norm = normalizeText(raw);
  if (!norm) return { key: "", label: "" };
  const aliased = TOPIC_ALIASES[norm];
  if (aliased) return aliased;
  return { key: norm, label: raw.trim() };
}

function splitEducationField(rawEducation: string): string[] {
  if (!rawEducation) return [];
  return rawEducation
    .split(/[;|]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function capitalizeFirst(sentence: string): string {
  if (!sentence) return "";
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function textContainsTopic(haystackNormalized: string, topicKey: string): boolean {
  if (!haystackNormalized || !topicKey) return false;
  if (topicKey.length <= 2) {
    return haystackNormalized.split(" ").includes(topicKey);
  }
  const paddedHaystack = ` ${haystackNormalized} `;
  return paddedHaystack.includes(` ${topicKey} `);
}

export function scoreFounderAgainstProfile(
  profile: UserProfile,
  founder: Founder,
  startup: Startup
): FounderMatch {
  const overlaps: MatchOverlap[] = [];

  // 1. Shared college (+3 each)
  const userColleges = new Map<string, string>();
  for (const edu of profile.education) {
    const canon = canonicalizeCollege(edu);
    if (canon.key) userColleges.set(canon.key, canon.label);
  }
  const matchedColleges = new Set<string>();
  for (const founderEduPart of splitEducationField(founder.education)) {
    const canon = canonicalizeCollege(founderEduPart);
    if (canon.key && userColleges.has(canon.key) && !matchedColleges.has(canon.key)) {
      matchedColleges.add(canon.key);
      const label = userColleges.get(canon.key) ?? canon.label;
      overlaps.push({
        kind: "college",
        label,
        points: SCORE_WEIGHTS.college,
        clause: `both studied at ${label}`,
      });
    }
  }

  // 2. Shared past company (+3 each)
  const userCompanies = new Map<string, string>();
  for (const company of profile.companies) {
    const canon = canonicalizeCompany(company);
    if (canon.key) userCompanies.set(canon.key, canon.label);
  }
  const matchedCompanies = new Set<string>();
  for (const founderCompany of founder.past_companies ?? []) {
    const canon = canonicalizeCompany(founderCompany);
    if (
      canon.key &&
      userCompanies.has(canon.key) &&
      !matchedCompanies.has(canon.key)
    ) {
      matchedCompanies.add(canon.key);
      const label = userCompanies.get(canon.key) ?? canon.label;
      overlaps.push({
        kind: "company",
        label,
        points: SCORE_WEIGHTS.company,
        clause: `both worked at ${label}`,
      });
    }
  }

  // 3. Shared skill or sector interest (+2 each unique topic)
  const userTopics = new Map<string, { label: string; source: "skill" | "interest" }>();
  for (const interest of profile.interests) {
    const canon = canonicalizeTopic(interest);
    if (canon.key && !userTopics.has(canon.key)) {
      userTopics.set(canon.key, { label: canon.label, source: "interest" });
    }
  }
  for (const skill of profile.skills) {
    const canon = canonicalizeTopic(skill);
    if (canon.key && !userTopics.has(canon.key)) {
      userTopics.set(canon.key, { label: canon.label, source: "skill" });
    }
  }

  const founderTopicMap = new Map<string, string>();
  for (const fInterest of founder.interests ?? []) {
    const canon = canonicalizeTopic(fInterest);
    if (canon.key && !founderTopicMap.has(canon.key)) {
      founderTopicMap.set(canon.key, canon.label);
    }
  }
  const startupSectorCanon = canonicalizeTopic(startup.sector);
  if (startupSectorCanon.key && !founderTopicMap.has(startupSectorCanon.key)) {
    founderTopicMap.set(startupSectorCanon.key, startupSectorCanon.label);
  }

  const startupTextNorm = normalizeText(
    `${startup.sector} ${startup.description} ${startup.why_work_here}`
  );
  const matchedTopics = new Set<string>();

  for (const [topicKey, userTopic] of userTopics.entries()) {
    if (matchedTopics.has(topicKey)) continue;

    if (founderTopicMap.has(topicKey)) {
      matchedTopics.add(topicKey);
      const label = founderTopicMap.get(topicKey) ?? userTopic.label;
      overlaps.push({
        kind: "interest",
        label,
        points: SCORE_WEIGHTS.interest,
        clause:
          userTopic.source === "interest"
            ? `shared interest in ${label}`
            : `aligned ${label} skill`,
      });
    } else if (textContainsTopic(startupTextNorm, topicKey)) {
      matchedTopics.add(topicKey);
      overlaps.push({
        kind: "interest",
        label: userTopic.label,
        points: SCORE_WEIGHTS.interest,
        clause:
          userTopic.source === "interest"
            ? `shared interest in ${userTopic.label}`
            : `aligned ${userTopic.label} background for ${startup.name}`,
      });
    }
  }

  // 4. Same city (+1)
  const userCity = canonicalizeCity(profile.city);
  const startupCity = canonicalizeCity(startup.city);
  if (userCity.key && startupCity.key && userCity.key === startupCity.key) {
    const displayCity =
      normalizeText(profile.city) === normalizeText(startup.city)
        ? startup.city
        : startupCity.label;
    overlaps.push({
      kind: "city",
      label: displayCity,
      points: SCORE_WEIGHTS.city,
      clause: `both in ${displayCity}`,
    });
  }

  const score = overlaps.reduce((sum, item) => sum + item.points, 0);

  let reason: string;
  if (overlaps.length > 0) {
    reason = capitalizeFirst(overlaps.map((o) => o.clause).join("; "));
  } else {
    const sectorFallback = startup.sector
      ? `interest in ${startup.sector}`
      : `Indian startup pool${startup.city ? ` (${startup.city})` : ""}`;
    reason = `No direct overlap; matched on ${sectorFallback}`;
  }

  return {
    founder,
    startup,
    score,
    overlaps,
    reason,
  };
}

export function rankFoundersForProfile(
  profile: UserProfile,
  rows: FounderWithStartupRow[]
): FounderMatch[] {
  return rows
    .map((row) => {
      const startup = row.startups;
      const founder: Founder = {
        id: row.id,
        startup_id: row.startup_id,
        name: row.name,
        role: row.role,
        education: row.education,
        past_companies: row.past_companies ?? [],
        interests: row.interests ?? [],
        public_profile_url: row.public_profile_url,
        email_guess: row.email_guess,
        email_status: row.email_status,
        source_url: row.source_url,
      };
      return scoreFounderAgainstProfile(profile, founder, startup);
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.overlaps.length !== a.overlaps.length) {
        return b.overlaps.length - a.overlaps.length;
      }
      const nameCmp = a.founder.name.localeCompare(b.founder.name);
      if (nameCmp !== 0) return nameCmp;
      return a.startup.name.localeCompare(b.startup.name);
    });
}
