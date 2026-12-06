"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { ChipInput } from "@/components/ChipInput";
import { Stepper } from "@/components/Stepper";
import { extractProfileFromText } from "@/lib/cv-parser";
import { extractTextFromPdfFile, ScannedPdfError } from "@/lib/pdf-browser";
import { getOrCreateClientSessionId } from "@/lib/session-client";

const EMAIL_STORAGE_KEY = "cold_outreach_user_email";

const SAMPLE_CV_TEXT = `Aarav Sharma
aarav.sharma@example.com | Bengaluru, India

Education
B.Tech in Computer Science, IIT Bombay (2020 - 2024)

Experience
Software Engineer Intern, Razorpay (May 2023 - Aug 2023)
Built payment gateway API tooling with TypeScript, Next.js, Node.js, and PostgreSQL.
Research Intern, Flipkart (Dec 2022 - Feb 2023)
Worked on Python ML pipelines, Docker, and Kubernetes deployments.

Skills
TypeScript, React, Next.js, Node.js, Python, PostgreSQL, GraphQL, Docker, Kubernetes, LLMs

Interests
Developer Tools, Fintech, AI Infrastructure, SaaS`;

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sessionId, setSessionId] = useState("");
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

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [parseError, setParseError] = useState<string | null>(null);
  const [parseNotice, setParseNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSavedProfile() {
      const id = getOrCreateClientSessionId();
      const cachedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY);

      try {
        const res = await fetch(
          `/api/profile?session_id=${encodeURIComponent(id)}`
        );
        if (cancelled) return;

        setSessionId(id);
        if (cachedEmail) setEmail(cachedEmail);

        if (!res.ok) return;
        const json = (await res.json()) as {
          profile?: {
            name?: string;
            city?: string;
            education?: string[];
            companies?: string[];
            skills?: string[];
            interests?: string[];
          } | null;
        };
        if (cancelled || !json.profile) return;
        setName(json.profile.name ?? "");
        setCity(json.profile.city ?? "");
        setEducation(json.profile.education ?? []);
        setCompanies(json.profile.companies ?? []);
        setSkills(json.profile.skills ?? []);
        setInterests(json.profile.interests ?? []);
      } catch {
        if (!cancelled) {
          setSessionId(id);
          if (cachedEmail) setEmail(cachedEmail);
        }
      } finally {
        if (!cancelled) setIsInitialLoading(false);
      }
    }

    void loadSavedProfile();
    return () => {
      cancelled = true;
    };
  }, []);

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

    const totalFacts =
      extracted.education.length +
      extracted.companies.length +
      extracted.skills.length +
      extracted.interests.length;

    setSaveSuccess(false);
    setParseError(null);
    setParseNotice(
      `Extracted ${totalFacts} structured facts from ${sourceLabel} locally in your browser. Review and edit the chips below before saving.`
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
          err instanceof Error
            ? err.message
            : "Failed to read PDF in the browser."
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
      setParseError("Please paste at least a short CV/bio snippet to extract facts.");
      return;
    }
    applyExtractedText(pastedText, "pasted text");
  }

  function handleLoadSample() {
    setPastedText(SAMPLE_CV_TEXT);
    setUploadedFileName(null);
    applyExtractedText(SAMPLE_CV_TEXT, "sample profile");
  }

  async function handleSaveProfile() {
    setSaveError(null);
    setSaveSuccess(false);

    const activeSessionId = sessionId || getOrCreateClientSessionId();
    if (!sessionId) setSessionId(activeSessionId);

    if (email.trim()) {
      window.localStorage.setItem(EMAIL_STORAGE_KEY, email.trim());
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: activeSessionId,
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
        setSaveError(json.error ?? "Could not save your profile.");
        return;
      }

      setSaveSuccess(true);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Network error while saving profile."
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
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="space-y-6">
        <Stepper currentStep={1} />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Step 1 of 5 · Add Background
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Tell us about your background
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Upload your CV PDF (parsed locally in your browser—it never leaves
              your device) or fill in your details directly.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-100"
          >
            Load Sample CV
          </button>
        </div>

        {/* Upload / Extract Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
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
                ? `Reading ${uploadedFileName ?? "PDF"} in your browser...`
                : "Drop your CV PDF here, or choose a file"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              100% client-side extraction via pdf.js + deterministic rules. No
              AI API calls, no server file upload.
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
                Extract Facts from Text
              </button>
            </div>
          )}

          {parseError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <p className="font-semibold">Could not extract text from PDF</p>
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
                Review &amp; Edit Extracted Facts
              </h2>
              <p className="text-xs text-slate-500">
                Only facts shown here will be used for matching and cold emails.
              </p>
            </div>
            {sessionId && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-slate-500">
                Session: {sessionId.slice(0, 8)}...
              </span>
            )}
          </div>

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
                    placeholder="e.g., Aarav Sharma"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Your Email (for test sends)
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
                placeholder="Type college/university and press Enter (e.g., IIT Delhi)"
                helperText="Matched against Indian colleges (IITs, NITs, BITS, IIITs, IIMs) + University/College/Institute patterns."
              />

              <ChipInput
                id="company-chips"
                label="Past Companies"
                items={companies}
                onChange={setCompanies}
                placeholder="Type company name and press Enter (e.g., Flipkart)"
                helperText="Matched against companies from founders.csv and well-known tech/consulting employers."
              />

              <ChipInput
                id="skill-chips"
                label="Skills"
                items={skills}
                onChange={setSkills}
                placeholder="Type skill and press Enter (e.g., TypeScript, Python)"
              />

              <ChipInput
                id="interest-chips"
                label="Interests & Target Sectors"
                items={interests}
                onChange={setInterests}
                placeholder="Type sector/interest and press Enter (e.g., AI, Fintech)"
              />

              {!hasAnyFact && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  Upload a PDF above, click <strong>Load Sample CV</strong>, or
                  add your details manually to unlock Step 2 matching.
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
                  <span>
                    Background saved to Supabase for your session.
                  </span>
                  <Link
                    href="/people"
                    className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                  >
                    Continue to Step 2: Find People →
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  Saved privately to your session in Supabase.
                </p>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveProfile}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? "Saving Profile..." : "Save Profile"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
