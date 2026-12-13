
"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  LoaderCircle,
  Sparkles,
  Target,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Resume = {
  id: string;
  file_name: string;
};

type MatchResult = {
  resumeId?: string;
  resumeName?: string;
  jobTitle?: string;
  company?: string;
  matchScore: number;
  verdict?: string;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  improvements: string[];
  keywordSuggestions: string[];
  actionPlan: string[];
};

export default function JobMatchPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeId, setResumeId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [error, setError] = useState("");

  async function loadResumes() {
    setLoadingResumes(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to access your resumes.");
        return;
      }

      const { data, error: dbError } = await supabase
        .from("resume_analyses")
        .select("id, file_name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (dbError) throw dbError;

      const list = (data || []) as Resume[];

      setResumes(list);

      if (list.length > 0) {
        setResumeId((current) =>
          list.some((item) => item.id === current)
            ? current
            : list[0].id
        );
      }
    } catch (err) {
      console.error("LOAD RESUMES ERROR:", err);
      setError("Unable to load resumes. Please refresh the page.");
    } finally {
      setLoadingResumes(false);
    }
  }

  useEffect(() => {
    loadResumes();
  }, []);

  async function handleAnalyze() {
    setError("");
    setResult(null);

    if (!resumeId) {
      setError("Please upload and select a resume first.");
      return;
    }

    if (jobDescription.trim().length < 100) {
      setError("Job description must contain at least 100 characters.");
      return;
    }

    if (jobDescription.length > 10000) {
      setError("Maximum limit is 10,000 characters.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/match-job", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeId,
          jobTitle,
          company,
          jobDescription: jobDescription.trim(),
        }),
      });

      const text = await response.text();

      let data: any;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Invalid server response. Check API route.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Job matching failed.");
      }

      if (typeof data.matchScore !== "number") {
        throw new Error("Invalid match report returned by the server.");
      }

      setResult({
        ...data,
        matchedSkills: data.matchedSkills || [],
        missingSkills: data.missingSkills || [],
        strengths: data.strengths || [],
        improvements: data.improvements || [],
        keywordSuggestions: data.keywordSuggestions || [],
        actionPlan: data.actionPlan || [],
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setResult(null);
    setError("");
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 text-white">
      <header>
        <div className="flex items-center gap-2 text-sm text-[#68e0aa]">
          <Sparkles size={16} />
          CAREER INTELLIGENCE
        </div>

        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
          Job Match Analysis
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/50">
          Discover how well your resume matches a job opportunity
          and identify the skills you need to improve.
        </p>
      </header>

      {!result ? (
        <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <article className="rounded-2xl border border-white/10 bg-[#151c25] p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#68e0aa]/10 text-[#68e0aa]">
                <BriefcaseBusiness size={20} />
              </span>

              <div>
                <h2 className="font-semibold">Opportunity details</h2>
                <p className="text-xs text-white/40">
                  Enter the job information below.
                </p>
              </div>
            </div>

            <div className="mt-7 space-y-5">
              <div>
                <label className="mb-2 block text-sm text-white/70">
                  Job title
                </label>
                <input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Software Developer"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1017] px-4 py-3 text-sm outline-none focus:border-[#68e0aa]/60"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-white/70">
                  Company
                </label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. TechNova Solutions"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1017] px-4 py-3 text-sm outline-none focus:border-[#68e0aa]/60"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm text-white/70">
                    Select resume
                  </label>

                  <button
                    type="button"
                    onClick={loadResumes}
                    disabled={loadingResumes}
                    className="flex items-center gap-1 text-xs text-[#68e0aa]"
                  >
                    <RefreshCw size={13} />
                    Refresh
                  </button>
                </div>

                <select
                  value={resumeId}
                  onChange={(e) => setResumeId(e.target.value)}
                  disabled={loadingResumes || resumes.length === 0}
                  className="w-full rounded-xl border border-white/10 bg-[#0b1017] px-4 py-3 text-sm text-white outline-none focus:border-[#68e0aa]/60 disabled:opacity-50"
                >
                  <option value="">
                    {loadingResumes
                      ? "Loading resumes..."
                      : resumes.length === 0
                        ? "No uploaded resumes found"
                        : "Select a resume"}
                  </option>

                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.file_name}
                    </option>
                  ))}
                </select>

                {!loadingResumes && resumes.length === 0 && (
                  <p className="mt-2 text-xs text-amber-300">
                    Upload a resume in Resume Analyzer first.
                  </p>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="text-sm text-white/70">
                    Job description
                  </label>

                  <span
                    className={`text-xs tabular-nums ${
                      jobDescription.length >= 10000
                        ? "text-amber-300"
                        : "text-white/40"
                    }`}
                  >
                    {jobDescription.length.toLocaleString()} / 10,000
                  </span>
                </div>

                <textarea
                  value={jobDescription}
                  onChange={(e) =>
                    setJobDescription(e.target.value.slice(0, 10000))
                  }
                  maxLength={10000}
                  rows={9}
                  placeholder="Paste the complete job description here..."
                  className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1017] px-4 py-4 text-sm leading-6 text-white outline-none placeholder:text-white/25 focus:border-[#68e0aa]/60"
                />

                <p className="mt-2 text-xs text-white/40">
                  Minimum 100 characters · Maximum 10,000 characters
                </p>
              </div>

              {error && (
                <div className="flex gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
                  <AlertCircle size={18} className="shrink-0" />
                  {error}
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={busy || loadingResumes || resumes.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#68e0aa] px-5 py-4 text-sm font-semibold text-[#07130d] transition hover:bg-[#8aefbd] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Analyzing your match...
                  </>
                ) : (
                  <>
                    <Target size={18} />
                    Analyze job match
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </div>
          </article>

          <aside className="h-fit rounded-2xl border border-[#68e0aa]/15 bg-[#68e0aa]/5 p-6">
            <Sparkles size={22} className="text-[#68e0aa]" />

            <h3 className="mt-4 text-lg font-semibold">
              What you'll discover
            </h3>

            <ul className="mt-5 space-y-4">
              {[
                "Overall resume match score",
                "Matching skills",
                "Missing skills",
                "Suggested resume keywords",
                "Practical improvement roadmap",
              ].map((item) => (
                <li
                  key={item}
                  className="flex gap-3 text-sm leading-6 text-white/65"
                >
                  <Check
                    size={17}
                    className="mt-1 shrink-0 text-[#68e0aa]"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </aside>
        </section>
      ) : (
        <section className="space-y-6">
          <article className="rounded-2xl border border-white/10 bg-[#151c25] p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs tracking-widest text-[#68e0aa]">
                  MATCH REPORT
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {result.jobTitle || jobTitle || "Job opportunity"}
                </h2>
                <p className="mt-1 text-sm text-white/45">
                  {result.company || company || "Company"}
                </p>
              </div>

              <div className="text-right">
                <p className="text-4xl font-semibold text-[#68e0aa]">
                  {result.matchScore}%
                </p>
                <p className="text-xs text-white/40">Resume match</p>
              </div>
            </div>

            <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#68e0aa] transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, result.matchScore))}%`,
                }}
              />
            </div>

            {result.verdict && (
              <p className="mt-4 text-sm text-[#68e0aa]">
                {result.verdict}
              </p>
            )}

            <p className="mt-5 text-sm leading-7 text-white/65">
              {result.summary}
            </p>
          </article>

          <div className="grid gap-5 md:grid-cols-2">
            <ResultList title="Matching skills" items={result.matchedSkills} tone="green" />
            <ResultList title="Missing skills" items={result.missingSkills} tone="amber" />
            <ResultList title="Your strengths" items={result.strengths} tone="blue" />
            <ResultList title="Improvement areas" items={result.improvements} tone="amber" />
          </div>

          <article className="rounded-2xl border border-white/10 bg-[#151c25] p-6 sm:p-7">
            <h2 className="text-xl font-semibold">
              Language to consider
            </h2>

            <p className="mt-2 text-sm text-white/45">
              Use these terms only when they accurately describe your
              real skills and experience.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {result.keywordSuggestions.length > 0 ? (
                result.keywordSuggestions.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/75"
                  >
                    {item}
                  </span>
                ))
              ) : (
                <p className="text-sm text-white/45">
                  No keyword suggestions returned.
                </p>
              )}
            </div>
          </article>

          <article className="rounded-2xl border border-[#68e0aa]/20 bg-[#68e0aa]/5 p-6 sm:p-7">
            <span className="text-xs font-semibold tracking-[0.18em] text-[#68e0aa]">
              YOUR NEXT STEPS
            </span>

            <h2 className="mt-2 text-xl font-semibold">
              A practical action plan
            </h2>

            <ol className="mt-5 space-y-4">
              {result.actionPlan.map((item, index) => (
                <li key={`${index}-${item}`} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#68e0aa]/15 text-xs font-semibold text-[#68e0aa]">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-sm leading-6 text-white/70">
                    {item}
                  </p>
                </li>
              ))}
            </ol>
          </article>

          <button
            onClick={resetForm}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-4 text-sm font-semibold transition hover:border-[#68e0aa]/50 hover:text-[#68e0aa]"
          >
            <BriefcaseBusiness size={17} />
            Analyze another opportunity
          </button>
        </section>
      )}
    </main>
  );
}

function ResultList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "green" | "amber" | "blue";
}) {
  const toneClass = {
    green: "text-[#68e0aa] bg-[#68e0aa]/10",
    amber: "text-amber-300 bg-amber-300/10",
    blue: "text-sky-300 bg-sky-300/10",
  }[tone];

  return (
    <article className="rounded-2xl border border-white/10 bg-[#151c25] p-6">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneClass}`}
        >
          <Check size={18} />
        </span>
        <h2 className="font-semibold">{title}</h2>
      </div>

      {items.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className="flex gap-2 text-sm leading-6 text-white/70"
            >
              <Check
                className="mt-1 shrink-0 text-[#68e0aa]"
                size={15}
              />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-white/40">
          No items returned for this section.
        </p>
      )}
    </article>
  );
}
