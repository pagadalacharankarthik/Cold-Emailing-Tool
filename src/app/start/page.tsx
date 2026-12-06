"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { AppShell } from "@/components/AppShell";
import { ChipInput } from "@/components/ChipInput";
import { Stepper } from "@/components/Stepper";
import {
  extractProfileFromText,
  type FactSourceHint,
} from "@/lib/cv-parser";
import { extractTextFromPdfFile, ScannedPdfError } from "@/lib/pdf-browser";

const EMAIL_STORAGE_KEY = "cold_outreach_user_email";
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB limit

const CITY_SUGGESTIONS = [
  "Bengaluru",
  "Mumbai",
  "Gurugram",
  "Delhi NCR",
  "Chennai",
  "Hyderabad",
  "Pune",
];

export default function StartPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [education, setEducation] = useState<string[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [educationHints, setEducationHints] = useState<
    Record<string, FactSourceHint>
  >({});
  const [companyHints, setCompanyHints] = useState<
    Record<string, FactSourceHint>
  >({});
  const [skillHints, setSkillHints] = useState<Record<string, FactSourceHint>>(
    {}
  );
  const [interestHints, setInterestHints] = useState<
    Record<string, FactSourceHint>
  >({});

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [parseError, setParseError] = useState<string | null>(null);
  const [parseNotice, setParseNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchSavedProfile = useCallback(async () => {
    const cachedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY);
    const res = await fetch("/api/profile");
    const json = (await res.json()) as {
      profile?: {
        name?: string;
        city?: string;
        education?: string[];
        companies?: string[];
        skills?: string[];
        interests?: string[];
      } | null;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(json.error ?? "Could not load your saved background.");
    }
    return { cachedEmail, profile: json.profile ?? null };
  }, []);

  const handleRetryLoad = useCallback(async () => {
    setIsInitialLoading(true);
    setLoadError(null);
    try {
      const { cachedEmail, profile } = await fetchSavedProfile();
      if (cachedEmail) setEmail(cachedEmail);
      if (profile) {
        setName(profile.name ?? "");
        setCity(profile.city ?? "");
        setEducation(profile.education ?? []);
        setCompanies(profile.companies ?? []);
        setSkills(profile.skills ?? []);
        setInterests(profile.interests ?? []);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Network error while loading your saved background."
      );
    } finally {
      setIsInitialLoading(false);
    }
  }, [fetchSavedProfile]);

  useEffect(() => {
    let cancelled = false;

    fetchSavedProfile()
      .then(({ cachedEmail, profile }) => {
        if (cancelled) return;
        if (cachedEmail) setEmail(cachedEmail);
        if (profile) {
          setName(profile.name ?? "");
          setCity(profile.city ?? "");
          setEducation(profile.education ?? []);
          setCompanies(profile.companies ?? []);
          setSkills(profile.skills ?? []);
          setInterests(profile.interests ?? []);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Could not load your saved background."
        );
      })
      .finally(() => {
        if (!cancelled) setIsInitialLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchSavedProfile]);

  function applyExtractedText(rawText: string, sourceLabel: string) {
    const extracted = extractProfileFromText(rawText);

    if (extracted.name) setName(extracted.name);
    if (extracted.email) {
      setEmail(extracted.email);
      window.localStorage.setItem(EMAIL_STORAGE_KEY, extracted.email);
    }
    if (extracted.city) setCity(extracted.city);
    setEducation(extracted.education);
    setCompanies(extracted.companies);
    setSkills(extracted.skills);
    setInterests(extracted.interests);
    if (extracted.hints) {
      setEducationHints(extracted.hints.education);
      setCompanyHints(extracted.hints.companies);
      setSkillHints(extracted.hints.skills);
      setInterestHints(extracted.hints.interests);
    }

    const totalFacts =
      extracted.education.length +
      extracted.companies.length +
      extracted.skills.length +
      extracted.interests.length;

    setSaveSuccess(false);
    setParseError(null);
    setParseNotice(
      totalFacts > 0
        ? `Found ${totalFacts} details from ${sourceLabel}. Review or edit them below before saving.`
        : `Read ${sourceLabel}, but no matching colleges, companies, or skills were detected automatically. Add your details below.`
    );
  }

  async function handlePdfFile(file: File) {
    setParseError(null);
    setParseNotice(null);
    setSaveError(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setParseError("Please upload a PDF file (.pdf).");
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setParseError(
        "This PDF is larger than 5 MB. Upload a smaller PDF or paste your CV text below."
      );
      return;
    }

    setIsParsingPdf(true);
    setUploadedFileName(file.name);
    try {
      const text = await extractTextFromPdfFile(file);
      applyExtractedText(text, file.name);
    } catch (err) {
      if (err instanceof ScannedPdfError) {
        setParseError(err.message);
      } else {
        setParseError(
          err instanceof Error ? err.message : "Could not read this PDF file."
        );
      }
    } finally {
      setIsParsingPdf(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void handlePdfFile(file);
    }
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handlePdfFile(file);
    }
  }

  function handleParsePastedText() {
    setParseError(null);
    setParseNotice(null);
    if (pastedText.trim().length < 15) {
      setParseError(
        "Please paste at least a short CV or bio snippet to extract your background."
      );
      return;
    }
    applyExtractedText(pastedText, "your pasted text");
  }

  function handleClearForm() {
    setName("");
    setCity("");
    setEducation([]);
    setCompanies([]);
    setSkills([]);
    setInterests([]);
    setPastedText("");
    setUploadedFileName(null);
    setParseError(null);
    setParseNotice(null);
    setSaveError(null);
    setSaveSuccess(false);
  }

  async function handleSaveProfile(redirectToStep2 = false) {
    setSaveError(null);
    setSaveSuccess(false);

    if (email.trim()) {
      window.localStorage.setItem(EMAIL_STORAGE_KEY, email.trim());
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          education,
          companies,
          skills,
          interests,
        }),
      });

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSaveError(json.error ?? "Could not save your background.");
        return;
      }

      setSaveSuccess(true);
      if (redirectToStep2) {
        router.push("/people");
      }
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Network error while saving your background."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const hasAnyFact =
    Boolean(name.trim()) ||
    education.length > 0 ||
    companies.length > 0 ||
    skills.length > 0 ||
    interests.length > 0;

  return (
    <AppShell activeNav="start" showSearch={false}>
      <div className="mx-auto max-w-4xl space-y-6">
        <Stepper currentStep={1} />

        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Step 1 of 5 · Add Background
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Tell us about your background
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload your CV PDF or fill in your details below so we can match you
            with relevant Indian startup founders.
          </p>
        </div>

        {/* Upload / Extract Card */}
        <section className="animate-fade-up rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
              isDragging
                ? "border-indigo-500 bg-indigo-50/50"
                : "border-slate-200 bg-slate-50/60"
            }`}
          >
            <p className="text-sm font-medium text-slate-800">
              {isParsingPdf
                ? `Reading ${uploadedFileName ?? "your PDF"}...`
                : "Drop your CV PDF here, or choose a file"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Your CV stays private on your device—only the confirmed facts
              below are saved.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload CV PDF"
            />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isParsingPdf}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isParsingPdf ? "Extracting..." : "Upload CV (PDF)"}
              </button>
              <button
                type="button"
                onClick={() => setShowPasteBox((prev) => !prev)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {showPasteBox ? "Hide Paste Box" : "Paste CV Text Instead"}
              </button>
            </div>
          </div>

          {showPasteBox && (
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <label
                htmlFor="cv-paste-input"
                className="block text-xs font-medium text-slate-700"
              >
                Paste CV or LinkedIn summary text
              </label>
              <textarea
                id="cv-paste-input"
                rows={5}
                value={pastedText}
                onChange={(event) => setPastedText(event.target.value)}
                placeholder="Paste your education, experience, skills, and interests..."
                className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleParsePastedText}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
              >
                Extract Details from Text
              </button>
            </div>
          )}

          {parseError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <p className="font-semibold">Could not read CV</p>
              <p className="mt-0.5 text-xs text-red-800">{parseError}</p>
            </div>
          )}

          {parseNotice && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              {parseNotice}
            </div>
          )}
        </section>

        {/* Editable Profile Form */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Your Profile Details
              </h2>
              <p className="text-xs text-slate-500">
                Only verified details shown here will appear in your matches and
                outreach emails.
              </p>
            </div>
            {hasAnyFact && (
              <button
                type="button"
                onClick={handleClearForm}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
              >
                Clear Fields
              </button>
            )}
          </div>

          {loadError && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void handleRetryLoad()}
                className="rounded-md bg-red-700 px-3 py-1 font-semibold text-white hover:bg-red-800"
              >
                Try Again
              </button>
            </div>
          )}

          {isInitialLoading ? (
            <div className="space-y-4 py-4" aria-busy="true">
              <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
              <div className="h-20 w-full animate-pulse rounded-lg bg-slate-100" />
              <div className="h-20 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Your Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-city"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Preferred / Current City
                  </label>
                  <input
                    id="profile-city"
                    type="text"
                    list="india-cities"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="e.g., Bengaluru"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                  <datalist id="india-cities">
                    {CITY_SUGGESTIONS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <ChipInput
                id="education-chips"
                label="Education"
                items={education}
                onChange={setEducation}
                hints={educationHints}
                onHintChange={setEducationHints}
                placeholder="Type college or university and press Enter"
                helperText="Add your colleges, universities, or institutes."
              />

              <ChipInput
                id="company-chips"
                label="Past Companies"
                items={companies}
                onChange={setCompanies}
                hints={companyHints}
                onHintChange={setCompanyHints}
                placeholder="Type past company or internship and press Enter"
                helperText="Add employers or startups you have worked with."
              />

              <ChipInput
                id="skill-chips"
                label="Skills"
                items={skills}
                onChange={setSkills}
                hints={skillHints}
                onHintChange={setSkillHints}
                placeholder="Type a skill and press Enter (e.g., TypeScript, Python)"
              />

              <ChipInput
                id="interest-chips"
                label="Interests & Target Sectors"
                items={interests}
                onChange={setInterests}
                hints={interestHints}
                onHintChange={setInterestHints}
                placeholder="Type sector or interest and press Enter (e.g., AI, Fintech)"
              />

              {!hasAnyFact && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  Upload a CV PDF above or enter your education, companies,
                  skills, or interests to start finding matching founders.
                </div>
              )}

              {saveError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
                >
                  {saveError}
                </div>
              )}

              {saveSuccess && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  <span>Your background has been saved.</span>
                  <Link
                    href="/people"
                    className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                  >
                    Continue to Step 2: Find People →
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveProfile(false)}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Profile"}
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveProfile(true)}
                  className="rounded-xl bg-indigo-600 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 hover:shadow-md active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Find my people →"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
