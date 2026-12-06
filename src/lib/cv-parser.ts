export type FactSourceHint = "cv" | "keyword" | "manual";

export interface ExtractedProfile {
  name: string;
  email: string;
  education: string[];
  companies: string[];
  skills: string[];
  interests: string[];
  city: string;
  hints?: {
    education: Record<string, FactSourceHint>;
    companies: Record<string, FactSourceHint>;
    skills: Record<string, FactSourceHint>;
    interests: Record<string, FactSourceHint>;
  };
}

interface KeywordEntry {
  canonical: string;
  aliases: string[];
}

const INDIAN_COLLEGES: KeywordEntry[] = [
  { canonical: "IIT Bombay", aliases: ["iit bombay", "iitb", "indian institute of technology bombay", "indian institute of technology, bombay"] },
  { canonical: "IIT Delhi", aliases: ["iit delhi", "iitd", "indian institute of technology delhi", "indian institute of technology, delhi"] },
  { canonical: "IIT Madras", aliases: ["iit madras", "iitm", "indian institute of technology madras", "indian institute of technology, madras"] },
  { canonical: "IIT Kharagpur", aliases: ["iit kharagpur", "iitkgp", "indian institute of technology kharagpur", "indian institute of technology, kharagpur"] },
  { canonical: "IIT Kanpur", aliases: ["iit kanpur", "iitk", "indian institute of technology kanpur", "indian institute of technology, kanpur"] },
  { canonical: "IIT Roorkee", aliases: ["iit roorkee", "iitr", "indian institute of technology roorkee", "indian institute of technology, roorkee"] },
  { canonical: "IIT Guwahati", aliases: ["iit guwahati", "iitg", "indian institute of technology guwahati"] },
  { canonical: "IIT Hyderabad", aliases: ["iit hyderabad", "iith", "indian institute of technology hyderabad"] },
  { canonical: "IIT BHU", aliases: ["iit bhu", "iit (bhu)", "iit varanasi"] },
  { canonical: "IIT Indore", aliases: ["iit indore", "indian institute of technology indore"] },
  { canonical: "IIT Gandhinagar", aliases: ["iit gandhinagar", "indian institute of technology gandhinagar"] },
  { canonical: "IIT Patna", aliases: ["iit patna", "indian institute of technology patna"] },
  { canonical: "IIT Ropar", aliases: ["iit ropar", "indian institute of technology ropar"] },
  { canonical: "IIT Mandi", aliases: ["iit mandi", "indian institute of technology mandi"] },
  { canonical: "BITS Pilani", aliases: ["bits pilani", "birla institute of technology and science", "birla institute of technology & science"] },
  { canonical: "BITS Goa", aliases: ["bits goa", "bits pilani goa"] },
  { canonical: "BITS Hyderabad", aliases: ["bits hyderabad", "bits pilani hyderabad"] },
  { canonical: "IIIT Hyderabad", aliases: ["iiit hyderabad", "iiit-h", "iiith", "international institute of information technology, hyderabad", "international institute of information technology hyderabad"] },
  { canonical: "IIIT Bangalore", aliases: ["iiit bangalore", "iiit-b", "iiitb"] },
  { canonical: "IIIT Delhi", aliases: ["iiit delhi", "iiit-d", "iiitd"] },
  { canonical: "IIIT Allahabad", aliases: ["iiit allahabad", "iiit-a", "iiita"] },
  { canonical: "NIT Trichy", aliases: ["nit trichy", "nit tiruchirappalli", "national institute of technology tiruchirappalli"] },
  { canonical: "NIT Surathkal", aliases: ["nit surathkal", "nitk", "national institute of technology karnataka"] },
  { canonical: "NIT Warangal", aliases: ["nit warangal", "nitw", "national institute of technology warangal"] },
  { canonical: "NIT Calicut", aliases: ["nit calicut", "nitc"] },
  { canonical: "NIT Rourkela", aliases: ["nit rourkela", "nitr"] },
  { canonical: "NIT Allahabad", aliases: ["nit allahabad", "mnnit", "mnnit allahabad"] },
  { canonical: "NIT Jaipur", aliases: ["nit jaipur", "mnit jaipur"] },
  { canonical: "NIT Nagpur", aliases: ["nit nagpur", "vnit nagpur"] },
  { canonical: "IIM Ahmedabad", aliases: ["iim ahmedabad", "iima", "indian institute of management ahmedabad"] },
  { canonical: "IIM Bangalore", aliases: ["iim bangalore", "iimb", "indian institute of management bangalore"] },
  { canonical: "IIM Calcutta", aliases: ["iim calcutta", "iimc", "indian institute of management calcutta"] },
  { canonical: "IIM Lucknow", aliases: ["iim lucknow", "iiml", "indian institute of management lucknow"] },
  { canonical: "IIM Kozhikode", aliases: ["iim kozhikode", "iimk"] },
  { canonical: "IIM Indore", aliases: ["iim indore", "iimi"] },
  { canonical: "XLRI Jamshedpur", aliases: ["xlri", "xlri jamshedpur"] },
  { canonical: "ISB", aliases: ["indian school of business", "isb hyderabad", "isb mohali"] },
  { canonical: "NMIMS Mumbai", aliases: ["nmims", "narsee monjee institute of management studies"] },
  { canonical: "NSIT Delhi", aliases: ["nsit", "nsut", "netaji subhas institute of technology", "netaji subhas university of technology"] },
  { canonical: "DTU", aliases: ["delhi technological university", "dtu", "dce"] },
  { canonical: "PES University", aliases: ["pes university", "pesit", "pesu"] },
  { canonical: "VIT", aliases: ["vellore institute of technology", "vit vellore"] },
  { canonical: "SRM Institute", aliases: ["srm university", "srm institute of science and technology"] },
  { canonical: "Manipal Institute of Technology", aliases: ["manipal institute of technology", "mit manipal", "manipal university"] },
  { canonical: "RV College of Engineering", aliases: ["rvce", "r.v. college of engineering", "rv college of engineering"] },
  { canonical: "Bangalore Institute of Technology", aliases: ["bangalore institute of technology"] },
  { canonical: "College of Engineering Guindy", aliases: ["college of engineering, guindy", "college of engineering guindy", "anna university"] },
  { canonical: "Jadavpur University", aliases: ["jadavpur university"] },
  { canonical: "Delhi University", aliases: ["university of delhi", "delhi university"] },
  { canonical: "Mumbai University", aliases: ["university of mumbai", "mumbai university"] },
  { canonical: "Sydenham College Mumbai", aliases: ["sydenham college"] },
  { canonical: "Wilson College Mumbai", aliases: ["wilson college"] },
  { canonical: "Loyola College Chennai", aliases: ["loyola college"] },
  { canonical: "Amity University", aliases: ["amity university"] },
  { canonical: "Sri Venkateswara University", aliases: ["sri venkateswara university"] },
  { canonical: "Bharathidasan University", aliases: ["bharathidasan university"] },
  { canonical: "AVC College of Engineering", aliases: ["avc college of engineering"] },
  { canonical: "ITM Gwalior", aliases: ["itm gwalior"] },
  { canonical: "CDAC", aliases: ["cdac", "c-dac"] },
  { canonical: "ICAI", aliases: ["icai", "chartered accountant"] },
  { canonical: "Stanford University", aliases: ["stanford university", "stanford graduate school of business"] },
  { canonical: "UC Berkeley", aliases: ["uc berkeley", "university of california, berkeley", "haas school of business"] },
  { canonical: "Carnegie Mellon University", aliases: ["carnegie mellon university", "cmu"] },
  { canonical: "Columbia University", aliases: ["columbia university", "columbia engineering"] },
  { canonical: "ETH Zurich", aliases: ["eth zurich"] },
  { canonical: "UCLA", aliases: ["ucla", "university of california, los angeles"] },
];

// Companies appearing across data/founders.csv + well-known Indian & global companies
const COMPANIES: KeywordEntry[] = [
  // Startups in data/startups.csv & data/founders.csv
  { canonical: "Sarvam AI", aliases: ["sarvam ai", "sarvam"] },
  { canonical: "Composio", aliases: ["composio"] },
  { canonical: "TrueFoundry", aliases: ["truefoundry"] },
  { canonical: "BrowserStack", aliases: ["browserstack"] },
  { canonical: "Postman", aliases: ["postman"] },
  { canonical: "Razorpay", aliases: ["razorpay"] },
  { canonical: "Chargebee", aliases: ["chargebee"] },
  { canonical: "Hasura", aliases: ["hasura"] },
  { canonical: "Sprinto", aliases: ["sprinto"] },
  { canonical: "Rocketlane", aliases: ["rocketlane"] },
  { canonical: "Zerodha", aliases: ["zerodha"] },
  { canonical: "Groww", aliases: ["groww"] },
  { canonical: "CRED", aliases: ["cred"] },
  { canonical: "Jupiter", aliases: ["jupiter money", "jupiter"] },
  { canonical: "Cashfree Payments", aliases: ["cashfree", "cashfree payments"] },
  { canonical: "Zepto", aliases: ["zepto"] },
  { canonical: "Ather Energy", aliases: ["ather energy", "ather"] },
  { canonical: "Porter", aliases: ["porter"] },
  { canonical: "Shipsy", aliases: ["shipsy"] },
  { canonical: "Zetwerk", aliases: ["zetwerk"] },
  { canonical: "Neysa", aliases: ["neysa"] },
  { canonical: "Ultrahuman", aliases: ["ultrahuman"] },
  { canonical: "Exponent Energy", aliases: ["exponent energy"] },
  { canonical: "Pixxel", aliases: ["pixxel"] },
  { canonical: "Agnikul Cosmos", aliases: ["agnikul", "agnikul cosmos"] },
  { canonical: "Jar", aliases: ["myjar", "jar app"] },
  { canonical: "Scaler", aliases: ["scaler", "interviewbit"] },
  { canonical: "Atomicwork", aliases: ["atomicwork"] },
  { canonical: "Meesho", aliases: ["meesho"] },
  { canonical: "Darwinbox", aliases: ["darwinbox"] },

  // Past companies appearing in data/founders.csv
  { canonical: "UIDAI (Aadhaar)", aliases: ["uidai", "aadhaar"] },
  { canonical: "Magma Design Automation", aliases: ["magma design automation"] },
  { canonical: "Synopsys", aliases: ["synopsys"] },
  { canonical: "EkStep Foundation", aliases: ["ekstep", "ekstep foundation"] },
  { canonical: "Khosla Labs", aliases: ["khosla labs"] },
  { canonical: "AI4Bharat", aliases: ["ai4bharat"] },
  { canonical: "IBM Research", aliases: ["ibm research"] },
  { canonical: "Microsoft Research", aliases: ["microsoft research"] },
  { canonical: "Cogno AI", aliases: ["cogno ai"] },
  { canonical: "AllinCall", aliases: ["allincall"] },
  { canonical: "Rubrik", aliases: ["rubrik"] },
  { canonical: "Nirvana Insurance", aliases: ["nirvana insurance"] },
  { canonical: "Meta", aliases: ["meta", "facebook"] },
  { canonical: "Reflektion", aliases: ["reflektion"] },
  { canonical: "EntHire", aliases: ["enthire"] },
  { canonical: "WorldQuant", aliases: ["worldquant"] },
  { canonical: "QuarkBase", aliases: ["quarkbase"] },
  { canonical: "QuarkRank", aliases: ["quarkrank"] },
  { canonical: "Downcase", aliases: ["downcase"] },
  { canonical: "Yahoo", aliases: ["yahoo"] },
  { canonical: "Vikram Sarabhai Space Centre", aliases: ["vikram sarabhai space centre", "vssc"] },
  { canonical: "TeliportMe", aliases: ["teliportme"] },
  { canonical: "Adobe", aliases: ["adobe"] },
  { canonical: "VMware", aliases: ["vmware"] },
  { canonical: "WalmartLabs", aliases: ["walmartlabs", "walmart labs", "walmart global tech"] },
  { canonical: "Schlumberger", aliases: ["schlumberger", "slb"] },
  { canonical: "Microsoft", aliases: ["microsoft"] },
  { canonical: "MatexNet", aliases: ["matexnet"] },
  { canonical: "Tata Consultancy Services", aliases: ["tata consultancy services", "tcs"] },
  { canonical: "Cognizant", aliases: ["cognizant", "cts"] },
  { canonical: "Zoho", aliases: ["zoho", "adventnet"] },
  { canonical: "RecruiterBox", aliases: ["recruiterbox"] },
  { canonical: "ZS", aliases: ["zs associates"] },
  { canonical: "HSBC", aliases: ["hsbc"] },
  { canonical: "Konotor", aliases: ["konotor"] },
  { canonical: "Freshworks", aliases: ["freshworks", "freshdesk"] },
  { canonical: "Reliance Money", aliases: ["reliance money"] },
  { canonical: "True Beacon", aliases: ["true beacon"] },
  { canonical: "Flipkart", aliases: ["flipkart"] },
  { canonical: "Eduflix", aliases: ["eduflix"] },
  { canonical: "FreeCharge", aliases: ["freecharge"] },
  { canonical: "Citrus Pay", aliases: ["citrus pay"] },
  { canonical: "PayU India", aliases: ["payu", "payu india"] },
  { canonical: "LazyPay", aliases: ["lazypay"] },
  { canonical: "ICICI Bank", aliases: ["icici bank", "icici"] },
  { canonical: "Amazon", aliases: ["amazon", "aws"] },
  { canonical: "BankBazaar", aliases: ["bankbazaar"] },
  { canonical: "KiranaKart", aliases: ["kiranakart"] },
  { canonical: "ITC Limited", aliases: ["itc limited", "itc ltd"] },
  { canonical: "Rocket Internet", aliases: ["rocket internet"] },
  { canonical: "J.P. Morgan", aliases: ["j.p. morgan", "jp morgan", "jpmorgan"] },
  { canonical: "Deutsche Bank", aliases: ["deutsche bank"] },
  { canonical: "Avanti Fellows", aliases: ["avanti fellows"] },
  { canonical: "Teach For India", aliases: ["teach for india"] },
  { canonical: "McKinsey & Company", aliases: ["mckinsey", "mckinsey & company"] },
  { canonical: "Netmagic Solutions", aliases: ["netmagic", "netmagic solutions"] },
  { canonical: "NTT Communications", aliases: ["ntt communications", "ntt"] },
  { canonical: "Roadrunnr", aliases: ["roadrunnr", "runnr"] },
  { canonical: "Zomato", aliases: ["zomato"] },
  { canonical: "Hyperloop India", aliases: ["hyperloop india"] },
  { canonical: "Marsplay", aliases: ["marsplay"] },
  { canonical: "Fab.com", aliases: ["fab.com"] },
  { canonical: "Minjar", aliases: ["minjar"] },
  { canonical: "Nutanix", aliases: ["nutanix"] },
  { canonical: "ManageEngine", aliases: ["manageengine"] },
  { canonical: "Accenture", aliases: ["accenture"] },
  { canonical: "InMobi", aliases: ["inmobi"] },
  { canonical: "Sony", aliases: ["sony"] },
  { canonical: "Samsung Electronics", aliases: ["samsung", "samsung electronics"] },
  { canonical: "Ernst & Young (EY)", aliases: ["ernst & young", "ernst and young", "ey"] },
  { canonical: "Verizon", aliases: ["verizon"] },
  { canonical: "Google", aliases: ["google"] },

  // Well-known tech, consulting & Indian startup employers
  { canonical: "Swiggy", aliases: ["swiggy"] },
  { canonical: "PhonePe", aliases: ["phonepe"] },
  { canonical: "Paytm", aliases: ["paytm"] },
  { canonical: "Ola", aliases: ["ola cabs", "ola electric", "ani technologies"] },
  { canonical: "Uber", aliases: ["uber"] },
  { canonical: "Atlassian", aliases: ["atlassian"] },
  { canonical: "Stripe", aliases: ["stripe"] },
  { canonical: "Salesforce", aliases: ["salesforce"] },
  { canonical: "Oracle", aliases: ["oracle"] },
  { canonical: "SAP", aliases: ["sap labs", "sap"] },
  { canonical: "IBM", aliases: ["ibm"] },
  { canonical: "Infosys", aliases: ["infosys"] },
  { canonical: "Wipro", aliases: ["wipro"] },
  { canonical: "HCLTech", aliases: ["hcltech", "hcl technologies"] },
  { canonical: "Deloitte", aliases: ["deloitte"] },
  { canonical: "PwC", aliases: ["pwc", "pricewaterhousecoopers"] },
  { canonical: "KPMG", aliases: ["kpmg"] },
  { canonical: "Goldman Sachs", aliases: ["goldman sachs"] },
  { canonical: "Morgan Stanley", aliases: ["morgan stanley"] },
  { canonical: "Boston Consulting Group", aliases: ["boston consulting group", "bcg"] },
  { canonical: "Bain & Company", aliases: ["bain & company", "bain and company"] },
  { canonical: "Nykaa", aliases: ["nykaa"] },
  { canonical: "Lenskart", aliases: ["lenskart"] },
  { canonical: "Dream11", aliases: ["dream11", "dream sports"] },
  { canonical: "Unacademy", aliases: ["unacademy"] },
  { canonical: "Pine Labs", aliases: ["pine labs"] },
  { canonical: "Khatabook", aliases: ["khatabook"] },
  { canonical: "ClearTax", aliases: ["cleartax", "clear"] },
];

const SKILLS: KeywordEntry[] = [
  { canonical: "TypeScript", aliases: ["typescript"] },
  { canonical: "JavaScript", aliases: ["javascript"] },
  { canonical: "Python", aliases: ["python"] },
  { canonical: "Java", aliases: ["java"] },
  { canonical: "Go", aliases: ["golang"] },
  { canonical: "Rust", aliases: ["rust"] },
  { canonical: "C++", aliases: ["c++"] },
  { canonical: "C#", aliases: ["c#"] },
  { canonical: "React", aliases: ["react", "reactjs", "react.js"] },
  { canonical: "Next.js", aliases: ["next.js", "nextjs"] },
  { canonical: "Node.js", aliases: ["node.js", "nodejs"] },
  { canonical: "Express", aliases: ["express.js", "expressjs"] },
  { canonical: "FastAPI", aliases: ["fastapi"] },
  { canonical: "Django", aliases: ["django"] },
  { canonical: "Spring Boot", aliases: ["spring boot"] },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { canonical: "HTML/CSS", aliases: ["html", "css"] },
  { canonical: "SQL", aliases: ["sql"] },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { canonical: "MySQL", aliases: ["mysql"] },
  { canonical: "MongoDB", aliases: ["mongodb"] },
  { canonical: "Redis", aliases: ["redis"] },
  { canonical: "Supabase", aliases: ["supabase"] },
  { canonical: "Firebase", aliases: ["firebase"] },
  { canonical: "GraphQL", aliases: ["graphql"] },
  { canonical: "REST APIs", aliases: ["rest api", "rest apis", "restful"] },
  { canonical: "gRPC", aliases: ["grpc"] },
  { canonical: "Kafka", aliases: ["kafka", "apache kafka"] },
  { canonical: "Docker", aliases: ["docker"] },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { canonical: "AWS", aliases: ["aws", "amazon web services"] },
  { canonical: "GCP", aliases: ["gcp", "google cloud"] },
  { canonical: "Azure", aliases: ["azure"] },
  { canonical: "Terraform", aliases: ["terraform"] },
  { canonical: "CI/CD", aliases: ["ci/cd", "github actions", "jenkins"] },
  { canonical: "Linux", aliases: ["linux"] },
  { canonical: "Git", aliases: ["git", "github"] },
  { canonical: "Machine Learning", aliases: ["machine learning", "ml"] },
  { canonical: "Deep Learning", aliases: ["deep learning"] },
  { canonical: "LLMs", aliases: ["llm", "llms", "large language model", "large language models"] },
  { canonical: "PyTorch", aliases: ["pytorch"] },
  { canonical: "TensorFlow", aliases: ["tensorflow"] },
  { canonical: "NLP", aliases: ["nlp", "natural language processing"] },
  { canonical: "RAG", aliases: ["retrieval augmented generation", "rag"] },
  { canonical: "MLOps", aliases: ["mlops"] },
  { canonical: "Data Engineering", aliases: ["data engineering", "etl", "spark", "airflow"] },
  { canonical: "Distributed Systems", aliases: ["distributed systems", "microservices"] },
  { canonical: "System Design", aliases: ["system design"] },
  { canonical: "React Native", aliases: ["react native"] },
  { canonical: "Flutter", aliases: ["flutter"] },
  { canonical: "Android", aliases: ["android", "kotlin"] },
  { canonical: "iOS", aliases: ["ios", "swift"] },
  { canonical: "Embedded Systems", aliases: ["embedded systems", "firmware", "rtos"] },
  { canonical: "Hardware Engineering", aliases: ["pcb", "cad", "solidworks", "vlsi"] },
  { canonical: "Product Management", aliases: ["product management", "product manager", "prd", "roadmapping"] },
  { canonical: "UI/UX Design", aliases: ["ui/ux", "ux design", "product design", "figma"] },
  { canonical: "Data Analytics", aliases: ["data analytics", "tableau", "power bi", "excel"] },
  { canonical: "Growth & Marketing", aliases: ["growth marketing", "seo", "performance marketing", "gtm"] },
  { canonical: "Sales & BD", aliases: ["b2b sales", "business development", "enterprise sales"] },
  { canonical: "Financial Modeling", aliases: ["financial modeling", "valuation", "accounting"] },
  { canonical: "Security & Compliance", aliases: ["soc 2", "iso 27001", "cybersecurity", "appsec"] },
];

const INTEREST_SECTORS: KeywordEntry[] = [
  { canonical: "AI", aliases: ["artificial intelligence", "generative ai", "genai", "ai"] },
  { canonical: "AI Infrastructure", aliases: ["ai infrastructure", "mlops", "llm infrastructure", "gpu cloud"] },
  { canonical: "AI Agents", aliases: ["ai agents", "agentic ai", "llm agents"] },
  { canonical: "Developer Tools", aliases: ["developer tools", "devtools", "developer experience", "apis", "api testing", "software testing"] },
  { canonical: "Fintech", aliases: ["fintech", "financial services", "financial inclusion"] },
  { canonical: "Payments", aliases: ["payments", "payment gateway", "upi", "digital payments"] },
  { canonical: "Neo-banking", aliases: ["neo-banking", "neobanking", "digital banking"] },
  { canonical: "Wealth & Investing", aliases: ["retail investing", "wealth management", "capital markets", "micro-savings"] },
  { canonical: "SaaS", aliases: ["saas", "b2b saas", "enterprise saas", "subscription billing"] },
  { canonical: "Security Compliance", aliases: ["security compliance", "soc 2", "infosec"] },
  { canonical: "Enterprise AI", aliases: ["enterprise ai", "it service management"] },
  { canonical: "E-Commerce", aliases: ["e-commerce", "ecommerce", "social commerce", "marketplace"] },
  { canonical: "Quick Commerce", aliases: ["quick commerce", "dark store", "hyperlocal"] },
  { canonical: "Electric Vehicles", aliases: ["electric vehicles", "ev", "battery tech", "ev charging"] },
  { canonical: "Climate & EV Tech", aliases: ["climate", "clean tech", "cleantech", "sustainability"] },
  { canonical: "Logistics", aliases: ["logistics", "last-mile", "freight"] },
  { canonical: "Supply Chain", aliases: ["supply chain"] },
  { canonical: "B2B Manufacturing", aliases: ["manufacturing", "industrial tech"] },
  { canonical: "Healthtech", aliases: ["healthtech", "health tech", "metabolic health", "wearables"] },
  { canonical: "Spacetech", aliases: ["spacetech", "space tech", "satellites", "aerospace", "rockets"] },
  { canonical: "EdTech", aliases: ["edtech", "engineering education", "upskilling"] },
  { canonical: "HRTech", aliases: ["hrtech", "hr tech", "hcm", "talent acquisition"] },
  { canonical: "Open Source", aliases: ["open source", "open-source"] },
  { canonical: "Cloud Infrastructure", aliases: ["cloud infrastructure", "data centers"] },
];

const CITIES: KeywordEntry[] = [
  { canonical: "Bengaluru", aliases: ["bengaluru", "bangalore"] },
  { canonical: "Mumbai", aliases: ["mumbai", "navi mumbai", "thane"] },
  { canonical: "Gurugram", aliases: ["gurugram", "gurgaon"] },
  { canonical: "Delhi NCR", aliases: ["delhi ncr", "new delhi", "delhi", "ncr"] },
  { canonical: "Noida", aliases: ["noida", "greater noida"] },
  { canonical: "Chennai", aliases: ["chennai"] },
  { canonical: "Hyderabad", aliases: ["hyderabad"] },
  { canonical: "Pune", aliases: ["pune"] },
  { canonical: "Kolkata", aliases: ["kolkata"] },
  { canonical: "Ahmedabad", aliases: ["ahmedabad"] },
  { canonical: "Jaipur", aliases: ["jaipur"] },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsAlias(textLower: string, alias: string): boolean {
  const escaped = escapeRegex(alias.toLowerCase());
  const pattern = new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "i");
  return pattern.test(textLower);
}

function matchDictionary(text: string, entries: KeywordEntry[]): string[] {
  const lower = text.toLowerCase();
  const seen = new Set<string>();
  const results: string[] = [];

  for (const entry of entries) {
    if (seen.has(entry.canonical)) continue;
    if (entry.aliases.some((alias) => containsAlias(lower, alias))) {
      seen.add(entry.canonical);
      results.push(entry.canonical);
    }
  }
  return results;
}

function extractGenericInstitutions(text: string): string[] {
  const results: string[] = [];
  const pattern =
    /\b(?:[A-Z][A-Za-z&.'-]+[ \t]+){0,4}(?:University|College|Institute)(?:[ \t]+(?:of|for)[ \t]+[A-Z][A-Za-z&.'-]+(?:[ \t]+[A-Z][A-Za-z&.'-]+){0,3})?(?:[ \t]+[A-Z][A-Za-z&.'-]+){0,2}\b/g;

  const matches = text.match(pattern) ?? [];
  for (const raw of matches) {
    const cleaned = raw.trim().replace(/[.,;:]+$/, "");
    if (cleaned.length < 6 || cleaned.length > 70) continue;
    // Skip overly generic single words or noise
    if (/^(University|College|Institute)$/i.test(cleaned)) continue;
    if (!results.includes(cleaned)) {
      results.push(cleaned);
    }
  }
  return results;
}

function extractEmail(text: string): string {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : "";
}

function extractName(text: string): string {
  const explicit = text.match(/(?:^|\n)\s*name\s*[:\-]\s*([A-Za-z][A-Za-z.\s]{1,50})/i);
  if (explicit?.[1]) {
    return explicit[1].trim();
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  for (const line of lines.slice(0, 8)) {
    const lower = line.toLowerCase();
    if (
      lower.includes("@") ||
      lower.includes("http") ||
      lower.includes("linkedin") ||
      lower.includes("github") ||
      lower.includes("resume") ||
      lower.includes("curriculum vitae") ||
      /\d{5,}/.test(line)
    ) {
      continue;
    }

    // Strip trailing contact separator if someone puts "Name | City"
    const candidate = line.split(/[|•]/)[0].trim();
    const words = candidate.split(/\s+/);
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      words.every((w) => /^[A-Z][a-zA-Z.'-]+$/.test(w))
    ) {
      return candidate;
    }
  }

  return "";
}

export function extractProfileFromText(rawText: string): ExtractedProfile {
  const text = rawText.trim();
  if (!text) {
    return {
      name: "",
      email: "",
      education: [],
      companies: [],
      skills: [],
      interests: [],
      city: "",
    };
  }

  const knownEducation = matchDictionary(text, INDIAN_COLLEGES);
  const genericInstitutions = extractGenericInstitutions(text);
  const education = [...knownEducation];

  for (const inst of genericInstitutions) {
    const instLower = inst.toLowerCase();
    const alreadyCovered = education.some(
      (known) =>
        known.toLowerCase().includes(instLower) ||
        instLower.includes(known.toLowerCase())
    );
    if (!alreadyCovered) {
      education.push(inst);
    }
  }

  const companies = matchDictionary(text, COMPANIES);
  const skills = matchDictionary(text, SKILLS);
  const interests = matchDictionary(text, INTEREST_SECTORS);
  const cities = matchDictionary(text, CITIES);

  const eduHints: Record<string, FactSourceHint> = {};
  for (const item of education) eduHints[item] = "cv";
  const compHints: Record<string, FactSourceHint> = {};
  for (const item of companies) compHints[item] = "cv";
  const skillHints: Record<string, FactSourceHint> = {};
  for (const item of skills) skillHints[item] = "cv";
  const interestHints: Record<string, FactSourceHint> = {};
  for (const item of interests) interestHints[item] = "keyword";

  return {
    name: extractName(text),
    email: extractEmail(text),
    education,
    companies,
    skills,
    interests,
    city: cities[0] ?? "",
    hints: {
      education: eduHints,
      companies: compHints,
      skills: skillHints,
      interests: interestHints,
    },
  };
}
