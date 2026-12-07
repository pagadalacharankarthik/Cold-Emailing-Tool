"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { ChipInput } from "@/components/ChipInput";
import { Stepper } from "@/components/Stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import {
  extractProfileFromText,
  type FactSourceHint,
} from "@/lib/cv-parser";
import { extractTextFromPdfFile, ScannedPdfError } from "@/lib/pdf-browser";
import {
  SAMPLE_PROFILE_STORAGE_KEY,
  SAMPLE_STUDENT_PROFILE,
} from "@/lib/sample-profile";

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

  const [isSampleProfile, setIsSampleProfile] = useState(false);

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

  const applySampleProfile = useCallback(async () => {
    setSaveError(null);
    setSaveSuccess(false);
    setParseError(null);
    setName(SAMPLE_STUDENT_PROFILE.name);
    setCity(SAMPLE_STUDENT_PROFILE.city);
    setEducation(SAMPLE_STUDENT_PROFILE.education);
    setCompanies(SAMPLE_STUDENT_PROFILE.companies);
    setSkills(SAMPLE_STUDENT_PROFILE.skills);
    setInterests(SAMPLE_STUDENT_PROFILE.interests);
    setEducationHints({ [SAMPLE_STUDENT_PROFILE.education[0]]: "manual" });
    setCompanyHints({ [SAMPLE_STUDENT_PROFILE.companies[0]]: "manual" });
    setIsSampleProfile(true);
    try {
      window.localStorage.setItem(SAMPLE_PROFILE_STORAGE_KEY, "1");
    } catch {
      // Ignore
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SAMPLE_STUDENT_PROFILE),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setParseNotice(
          "Sample student profile loaded and saved to your account. You can view ranked matches now or replace it with your own details anytime."
        );
      } else {
        const json = (await res.json()) as { error?: string };
        setSaveError(json.error ?? "Could not save sample profile.");
      }
    } catch {
      setSaveError("Network error while saving sample profile.");
    } finally {
      setIsSaving(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchSavedProfile()
      .then(({ cachedEmail, profile }) => {
        if (cancelled) return;
        if (cachedEmail) setEmail(cachedEmail);

        try {
          if (window.localStorage.getItem(SAMPLE_PROFILE_STORAGE_KEY) === "1") {
            setIsSampleProfile(true);
          }
        } catch {
          // Ignore
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get("sample") === "1") {
          void applySampleProfile();
          return;
        }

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
  }, [fetchSavedProfile, applySampleProfile]);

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
    setIsSampleProfile(false);
    try {
      window.localStorage.removeItem(SAMPLE_PROFILE_STORAGE_KEY);
    } catch {
      // Ignore
    }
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
    setIsSampleProfile(false);
    try {
      window.localStorage.removeItem(SAMPLE_PROFILE_STORAGE_KEY);
    } catch {
      // Ignore
    }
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
      <div className="space-y-6">
        <Stepper currentStep={1} />

        <div className="animate-fade-up">
          <Badge variant="accent">Step 1 of 5 · Add Background</Badge>
          <h1 className="font-display mt-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            Tell us about your{" "}
            <em className="font-normal italic text-[var(--primary)]">
              background
            </em>
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Upload your CV PDF or fill in your details below so we can match you
            with relevant Indian startup founders.
          </p>
        </div>

        {isSampleProfile && (
          <div
            role="status"
            className="animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--primary)]/40 bg-[var(--primary)]/10 px-4 py-3 text-xs text-[var(--ink)]"
          >
            <div>
              <p className="font-semibold">
                Sample Profile Active (Fictional Student: Rohan Verma)
              </p>
              <p className="mt-0.5 text-[var(--muted)]">
                Saved only to your account so you can explore ranked matches and
                drafts. Replace it with your own CV or facts anytime.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleClearForm}
            >
              Replace with my details
            </Button>
          </div>
        )}

        {/* Upload / Extract Card */}
        <Card data-tour="start-upload" className="animate-fade-up">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
              isDragging
                ? "border-[var(--primary)] bg-[var(--primary)]/10"
                : "border-[var(--border-strong)] bg-[var(--surface-subtle)]"
            }`}
          >
            <p className="text-sm font-medium text-[var(--ink)]">
              {isParsingPdf
                ? `Reading ${uploadedFileName ?? "your PDF"}...`
                : "Drop your CV PDF here, or choose a file"}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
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
              <Button
                type="button"
                variant="primary"
                disabled={isParsingPdf}
                onClick={() => fileInputRef.current?.click()}
              >
                {isParsingPdf ? "Extracting..." : "Upload CV (PDF)"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowPasteBox((prev) => !prev)}
              >
                {showPasteBox ? "Hide Paste Box" : "Paste CV Text Instead"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => void applySampleProfile()}
              >
                Try a sample profile
              </Button>
            </div>
          </div>

          {showPasteBox && (
            <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4">
              <label
                htmlFor="cv-paste-input"
                className="font-mono text-[11px] font-medium tracking-wider text-[var(--muted)] uppercase"
              >
                Paste CV or LinkedIn summary text
              </label>
              <textarea
                id="cv-paste-input"
                rows={5}
                value={pastedText}
                onChange={(event) => setPastedText(event.target.value)}
                placeholder="Paste your education, experience, skills, and interests..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--ring)] focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleParsePastedText}
              >
                Extract Details from Text
              </Button>
            </div>
          )}

          {parseError && (
            <div className="mt-4">
              <ToastBanner
                variant="error"
                title="Could not read CV"
                description={parseError}
              />
            </div>
          )}

          {parseNotice && (
            <div className="mt-4">
              <ToastBanner variant="success" title={parseNotice} />
            </div>
          )}
        </Card>

        {/* Editable Profile Form */}
        <Card className="animate-fade-up-delay-1">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                Your Profile Details
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Only verified details shown here will appear in your matches and
                outreach emails.
              </p>
            </div>
            {hasAnyFact && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearForm}
              >
                Clear Fields
              </Button>
            )}
          </div>

          {loadError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <ToastBanner variant="error" title={loadError} />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleRetryLoad()}
              >
                Try Again
              </Button>
            </div>
          )}

          {isInitialLoading ? (
            <div className="space-y-4 py-4" aria-busy="true">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="font-mono text-[11px] font-medium tracking-wider text-[var(--muted)] uppercase"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--ring)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="font-mono text-[11px] font-medium tracking-wider text-[var(--muted)] uppercase"
                  >
                    Your Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--ring)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-city"
                    className="font-mono text-[11px] font-medium tracking-wider text-[var(--muted)] uppercase"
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
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--ring)] focus:outline-none"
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
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--muted)]">
                  Upload a CV PDF above or enter your education, companies,
                  skills, or interests to start finding matching founders.
                </div>
              )}

              {saveError && (
                <ToastBanner variant="error" title={saveError} />
              )}

              {saveSuccess && (
                <ToastBanner
                  variant="success"
                  title="Your background has been saved."
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSaving}
                  onClick={() => handleSaveProfile(false)}
                >
                  {isSaving ? "Saving..." : "Save Profile"}
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={isSaving}
                  onClick={() => handleSaveProfile(true)}
                >
                  {isSaving ? "Saving..." : "Find my people →"}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
  );
}
