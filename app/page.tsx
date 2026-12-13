
"use client";

import { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  Check,
  FileText,
  LoaderCircle,
  Lock,
  LogOut,
  Sparkles,
  Trash2,
  Upload,
  Target,
  BriefcaseBusiness,
  FilePenLine,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import ResumeBuilder from "@/app/components/ResumeBuilder";

type Comment = {
  line: string;
  label: string;
  suggestion: string;
};

type Analysis = {
  id: string;
  file_name: string;
  resume_text: string;
  score: number;
  summary: string;
  strengths: string[];
  opportunities: string[];
  keywords: string[];
  comments: Comment[];
  created_at: string;
};

type MatchResult = {
  resumeId: string;
  resumeName: string;
  jobTitle: string;
  company: string;
  matchScore: number;
  verdict: string;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  improvements: string[];
  keywordSuggestions: string[];
  actionPlan: string[];
};

let supabase: ReturnType<typeof createClient> | null = null;

function getClient() {
  if (!supabase) {
    supabase = createClient();
  }

  return supabase;
}

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);

  const [view, setView] = useState<
    "overview" | "analyze" | "career" | "match" | "builder" | "settings"
  >("overview");

  const [selected, setSelected] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      const client = getClient();

      const {
        data: { user },
      } = await client.auth.getUser();

      setUser(user);

      if (user) {
        const { data, error } = await client
          .from("resume_analyses")
          .select(
            "id,file_name,resume_text,score,summary,strengths,opportunities,keywords,comments,created_at"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("LOAD ANALYSES ERROR:", error);
        }

        setAnalyses((data as Analysis[]) || []);
      } else {
        setAnalyses([]);
      }
    } catch (error) {
      console.error("LOAD ERROR:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();

    const {
      data: { subscription },
    } = getClient().auth.onAuthStateChange(() => {
      load();
    });

    return () => subscription.unsubscribe();
  }, []);

  const displayName =
    user?.user_metadata?.first_name ||
    user?.email?.split("@")[0] ||
    "there";

  const latest = analyses[0];

  const initials = displayName.slice(0, 2).toUpperCase();

  async function upload(file?: File) {
    setError("");

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only PDF and DOCX files are supported.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("This file is over 10MB. Choose a smaller resume.");
      return;
    }

    setBusy(true);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body,
      });

      const responseText = await response.text();

      let json: any = null;

      if (responseText.trim()) {
        try {
          json = JSON.parse(responseText);
        } catch {
          throw new Error(
            `Server returned an invalid response (${response.status}). Check the terminal.`
          );
        }
      }

      if (!response.ok) {
        throw new Error(
          json?.error || `Analysis failed (${response.status}).`
        );
      }

      if (!json) {
        throw new Error("The server returned an empty response.");
      }

      setAnalyses((current) => [json, ...current]);
      setSelected(json);
      setView("overview");
    } catch (error: any) {
      console.error("UPLOAD ERROR:", error);
      setError(error?.message || "Analysis failed. Please try again.");
    } finally {
      setBusy(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  async function signOut() {
    await getClient().auth.signOut();

    setUser(null);
    setAnalyses([]);
    setSelected(null);
    setView("overview");
  }

  async function deleteData() {
    if (
      !confirm(
        "Delete all resume analyses and extracted resume text?"
      )
    ) {
      return;
    }

    const { error } = await getClient()
      .from("resume_analyses")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      alert("Could not delete your data. Please try again.");
      return;
    }

    setAnalyses([]);
    setSelected(null);
    setView("overview");
  }

  if (loading) {
    return (
      <main className="loading-page">
        Loading your workspace…
      </main>
    );
  }

  if (!user) {
    return <Auth onDone={load} />;
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="wordmark">ResumeIQ</div>

        <span className="nav-caption">WORKSPACE</span>

        <nav>
          <button
            className={view === "overview" ? "active" : ""}
            onClick={() => {
              setView("overview");
              setSelected(null);
            }}
          >
            Overview
          </button>

          <button
            className={view === "analyze" ? "active" : ""}
            onClick={() => {
              setView("analyze");
              setSelected(null);
            }}
          >
            Analyze
          </button>

          <button
            className={view === "career" ? "active" : ""}
            onClick={() => {
              setView("career");
              setSelected(null);
            }}
          >
            Career DNA
          </button>

          <button
            className={view === "match" ? "active" : ""}
            onClick={() => {
              setView("match");
              setSelected(null);
            }}
          >
            <Target size={16} />
            Job Matcher
          </button>

          <button
            className={view === "builder" ? "active" : ""}
            onClick={() => {
              setView("builder");
              setSelected(null);
            }}
          >
            <FilePenLine size={16} />
            AI Resume Builder
          </button>

          <button
            className={view === "settings" ? "active" : ""}
            onClick={() => {
              setView("settings");
              setSelected(null);
            }}
          >
            Settings
          </button>
        </nav>

        <div className="sidebar-user">
          <span className="avatar">{initials}</span>

          <span>
            <b>{displayName}</b>
            <small>{user.email}</small>
          </span>

          <button aria-label="Sign out" onClick={signOut}>
            <LogOut />
          </button>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <span>
            {view === "overview"
              ? "Overview"
              : view === "analyze"
              ? "Analyze resume"
              : view === "career"
              ? "Career DNA"
              : view === "match"
              ? "Job Description Matcher"
              : view === "builder"
              ? "AI Resume Builder"
              : "Settings"}
          </span>

          <button
            className="user-pill"
            onClick={() => setView("settings")}
          >
            {initials}
          </button>
        </header>

        {view === "settings" ? (
          <Settings email={user.email} onDelete={deleteData} />
        ) : view === "analyze" ? (
          <Analyze
            busy={busy}
            error={error}
            inputRef={inputRef}
            onChoose={() => inputRef.current?.click()}
            onFile={upload}
          />
        ) : view === "career" ? (
          <CareerDNA
            analyses={analyses}
            onAnalyze={() => setView("analyze")}
          />
        ) : view === "match" ? (
          <JobMatcher analyses={analyses} />
        ) : view === "builder" ? (
          <ResumeBuilder analyses={analyses} />
        ) : selected ? (
          <Report
            analysis={selected}
            onBack={() => setSelected(null)}
          />
        ) : (
          <Overview
            latest={latest}
            analyses={analyses}
            onAnalyze={() => setView("analyze")}
            onOpen={setSelected}
          />
        )}
      </section>
    </main>
  );
}

/* AUTHENTICATION */

function getAuthMessage(
  error: { message?: string; status?: number } | null,
  mode: "in" | "up" | "reset"
) {
  const message = error?.message?.toLowerCase() || "";

  if (
    error?.status === 429 ||
    message.includes("rate limit") ||
    message.includes("too many")
  ) {
    return "Too many attempts. Please try again later.";
  }

  if (message.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }

  if (message.includes("email not confirmed")) {
    return "Your email has not been confirmed yet.";
  }

  if (
    mode === "up" &&
    message.includes("already registered")
  ) {
    return "This email is already registered. Please sign in.";
  }

  if (
    message.includes("password") &&
    (message.includes("weak") || message.includes("short"))
  ) {
    return "Password must be at least 8 characters.";
  }

  if (message.includes("invalid email")) {
    return "Enter a valid email address.";
  }

  return "Something went wrong. Please try again.";
}

function Auth({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const supabaseClient = getClient();

  async function handleSignIn(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);

    const { error: authError } =
      await supabaseClient.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    setBusy(false);

    if (authError) {
      console.error("SIGN IN ERROR:", authError);
      setError(getAuthMessage(authError, "in"));
      return;
    }

    onDone();
  }

  async function handleSignUp(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);

    const { data, error: authError } =
      await supabaseClient.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ||
            `${location.origin}/auth/callback`,
        },
      });

    setBusy(false);

    if (authError) {
      console.error("SIGN UP ERROR:", authError);
      setError(getAuthMessage(authError, "up"));
      return;
    }

    if (data.session) {
      onDone();
    } else {
      setNotice("Check your email for the confirmation link.");
    }
  }

  async function handleForgotPassword() {
    setError("");
    setNotice("");

    if (!email.trim()) {
      setError("Enter your email first.");
      return;
    }

    setBusy(true);

    const { error: authError } =
      await supabaseClient.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
        }
      );

    setBusy(false);

    if (authError) {
      setError(getAuthMessage(authError, "reset"));
      return;
    }

    setNotice("Password reset link sent. Check your email.");
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="wordmark">ResumeIQ</div>

        <h1>
          {mode === "in"
            ? "Welcome back."
            : "Start with your resume."}
        </h1>

        <p>
          Private, thoughtful feedback for your next opportunity.
        </p>

        <form
          onSubmit={mode === "in" ? handleSignIn : handleSignUp}
        >
          <label>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <div className="error">{error}</div>}
          {notice && <div className="notice">{notice}</div>}

          <button className="primary-button" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" />
            ) : (
              <ArrowRight />
            )}

            {busy
              ? "Working…"
              : mode === "in"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>

        <div className="auth-actions">
          {mode === "in" && (
            <button
              className="link-button forgot-link"
              disabled={busy}
              onClick={handleForgotPassword}
            >
              Forgot password?
            </button>
          )}

          <button
            className="link-button account-link"
            disabled={busy}
            onClick={() => {
              setMode(mode === "in" ? "up" : "in");
              setError("");
              setNotice("");
            }}
          >
            {mode === "in"
              ? "Need an account? Create one"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </main>
  );
}

/* OVERVIEW */

function Overview({
  latest,
  analyses,
  onAnalyze,
  onOpen,
}: {
  latest?: Analysis;
  analyses: Analysis[];
  onAnalyze: () => void;
  onOpen: (a: Analysis) => void;
}) {
  const chart = analyses.slice(0, 6).reverse();

  return (
    <section className="dashboard">
      <div className="welcome">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>Good morning.</h1>
          <p>A clearer read on what your resume is saying.</p>
        </div>

        <button className="primary-button" onClick={onAnalyze}>
          Upload a resume <ArrowRight />
        </button>
      </div>

      {latest ? (
        <>
          <div className="stat-grid">
            <article>
              <span>Latest score</span>
              <strong>{latest.score}</strong>
              <small>/100</small>
            </article>

            <article>
              <span>Strengths</span>
              <strong>{latest.strengths?.length || 0}</strong>
              <small>identified</small>
            </article>

            <article>
              <span>Opportunities</span>
              <strong>{latest.opportunities?.length || 0}</strong>
              <small>to explore</small>
            </article>
          </div>

          <div className="content-grid">
            <article className="paper">
              <div className="section-head">
                <div>
                  <span className="eyebrow">RECENT ANALYSIS</span>
                  <h2>{latest.file_name}</h2>
                </div>

                <button
                  className="link-button"
                  onClick={() => onOpen(latest)}
                >
                  View report <ArrowRight />
                </button>
              </div>

              <div className="score-line">
                <b>{latest.score}</b>
                <div>
                  <div className="progress">
                    <span style={{ width: `${latest.score}%` }} />
                  </div>
                  <small>Resume score</small>
                </div>
              </div>

              <p>{latest.summary}</p>

              <div className="tags">
                {latest.strengths?.slice(0, 3).map((x) => (
                  <span key={x}>
                    <Check /> {x}
                  </span>
                ))}
              </div>
            </article>

            <article className="paper">
              <div className="section-head">
                <div>
                  <span className="eyebrow">ACTIVITY</span>
                  <h2>Score over time</h2>
                </div>
              </div>

              {analyses.length < 2 ? (
                <div className="empty-chart">
                  Analyze another resume to see your score over time.
                </div>
              ) : (
                <div className="chart">
                  {chart.map((a) => (
                    <div className="chart-bar" key={a.id}>
                      <span style={{ height: `${a.score}%` }} />
                      <small>
                        {new Date(a.created_at).toLocaleDateString(
                          undefined,
                          { month: "short", day: "numeric" }
                        )}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        </>
      ) : (
        <div className="empty-state">
          <FileText />
          <h2>Your resume story starts here.</h2>
          <p>
            No analyses yet. Upload your first resume for a clear,
            honest review.
          </p>
          <button className="primary-button" onClick={onAnalyze}>
            Upload your first resume <Upload />
          </button>
        </div>
      )}
    </section>
  );
}

/* CAREER DNA */

function CareerDNA({
  analyses,
  onAnalyze,
}: {
  analyses: Analysis[];
  onAnalyze: () => void;
}) {
  const latest = analyses[0];

  const collectUnique = (
    key: "strengths" | "keywords" | "opportunities"
  ) =>
    Array.from(
      new Set(
        analyses.flatMap((analysis) =>
          Array.isArray(analysis[key]) ? analysis[key] : []
        )
      )
    );

  const strengths = collectUnique("strengths");
  const keywords = collectUnique("keywords");
  const opportunities = collectUnique("opportunities");

  return (
    <section className="dashboard">
      <div className="welcome">
        <div>
          <span className="eyebrow">YOUR PROFESSIONAL IDENTITY</span>
          <h1>Career DNA.</h1>
          <p>
            A growing picture of the strengths and skills visible in
            your uploaded resumes.
          </p>
        </div>

        <button className="primary-button" onClick={onAnalyze}>
          Analyze a resume <ArrowRight />
        </button>
      </div>

      {analyses.length === 0 ? (
        <div className="empty-state">
          <Sparkles />
          <h2>Your Career DNA starts with your resume.</h2>
          <p>
            Upload a resume to discover your strengths, keywords and
            growth areas.
          </p>
          <button className="primary-button" onClick={onAnalyze}>
            Upload your resume <Upload />
          </button>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <article>
              <span>Latest resume score</span>
              <strong>{latest?.score ?? "—"}</strong>
              <small>out of 100</small>
            </article>

            <article>
              <span>Strengths identified</span>
              <strong>{strengths.length}</strong>
              <small>across your analyses</small>
            </article>

            <article>
              <span>Skills & keywords</span>
              <strong>{keywords.length}</strong>
              <small>found in your resumes</small>
            </article>
          </div>

          <div className="content-grid">
            <article className="paper">
              <span className="eyebrow">YOUR STRENGTH PROFILE</span>
              <h2>What your resume already shows</h2>

              {strengths.length ? (
                <div className="tags">
                  {strengths.map((item) => (
                    <span key={item}>
                      <Check /> {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p>No strengths identified yet.</p>
              )}
            </article>

            <article className="paper">
              <span className="eyebrow">SKILL LANGUAGE</span>
              <h2>Keywords in your resumes</h2>

              {keywords.length ? (
                <div className="tags">
                  {keywords.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              ) : (
                <p>No keywords identified yet.</p>
              )}
            </article>

            <article className="paper">
              <span className="eyebrow">ROOM TO GROW</span>
              <h2>Opportunities to explore</h2>

              {opportunities.length ? (
                <ul>
                  {opportunities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>No growth opportunities listed yet.</p>
              )}
            </article>

            <article className="paper">
              <span className="eyebrow">PROFILE ACTIVITY</span>
              <h2>Your analysis history</h2>
              <p>
                {analyses.length} resume{" "}
                {analyses.length === 1 ? "analysis" : "analyses"}{" "}
                included in this view.
              </p>

              {latest && (
                <p>
                  Most recent: {latest.file_name} ·{" "}
                  {new Date(latest.created_at).toLocaleDateString()}
                </p>
              )}

              <p className="privacy">
                This profile summarizes information returned by your
                resume analyses. It does not add experience or
                qualifications that are not in your resume.
              </p>
            </article>
          </div>
        </>
      )}
    </section>
  );
}

/* RESUME ANALYZER */

function Analyze({
  busy,
  error,
  inputRef,
  onChoose,
  onFile,
}: {
  busy: boolean;
  error: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChoose: () => void;
  onFile: (file?: File) => void;
}) {
  return (
    <section className="analyze-view">
      <span className="eyebrow">RESUME ANALYZER</span>
      <h1>Make your next move clearer.</h1>

      <p>
        Upload a text-based PDF or DOCX. Your file is removed after
        analysis; only feedback is kept.
      </p>

      <div className="upload-card">
        <Upload />

        <h2>{busy ? "Reading your resume…" : "Upload your resume"}</h2>
        <p>PDF or DOCX, up to 10MB</p>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          hidden
          onChange={(e) => onFile(e.target.files?.[0])}
        />

        <button
          className="secondary-button"
          onClick={onChoose}
          disabled={busy}
        >
          {busy ? "Analyzing…" : "Choose file"}
          <ArrowRight />
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <p className="privacy">
        <Lock />
        Private by design. Uploaded files are deleted after analysis.
      </p>
    </section>
  );
}

/* JOB DESCRIPTION MATCHER */

function JobMatcher({ analyses }: { analyses: Analysis[] }) {
  const [resumeId, setResumeId] = useState(analyses[0]?.id || "");
  const [jobDescription, setJobDescription] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedResume = analyses.find((item) => item.id === resumeId);

  useEffect(() => {
    if (!analyses.length) {
      setResumeId("");
      return;
    }

    if (!analyses.some((item) => item.id === resumeId)) {
      setResumeId(analyses[0].id);
    }
  }, [analyses, resumeId]);

  async function analyzeMatch() {
    setError("");
    setResult(null);

    if (!selectedResume) {
      setError("Please select a resume first.");
      return;
    }

    if (!jobTitle.trim()) {
      setError("Please enter the job title.");
      return;
    }

    if (jobDescription.trim().length < 100) {
      setError(
        "Please enter a complete job description (at least 100 characters)."
      );
      return;
    }

    if (jobDescription.length > 20000) {
      setError("Job description is too long. Maximum 20,000 characters.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/match-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeId: selectedResume.id,
          jobDescription: jobDescription.trim(),
          jobTitle: jobTitle.trim(),
          company: company.trim(),
        }),
      });

      const responseText = await response.text();

      let data: any;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an invalid response (${response.status}). Check the terminal and API route path.`
        );
      }

      if (!response.ok) {
        throw new Error(data?.error || "Job matching failed.");
      }

      if (typeof data?.matchScore !== "number") {
        throw new Error("The server returned an incomplete match report.");
      }

      setResult(data as MatchResult);
    } catch (err: any) {
      console.error("JOB MATCH ERROR:", err);
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="dashboard job-matcher">
      <div className="welcome">
        <div>
          <span className="eyebrow">CAREER INTELLIGENCE</span>
          <h1>Find your fit.</h1>
          <p>
            See how closely your resume aligns with your next opportunity.
          </p>
        </div>
      </div>

      {analyses.length === 0 ? (
        <div className="empty-state">
          <BriefcaseBusiness />
          <h2>Start with your resume.</h2>
          <p>
            Upload and analyze a resume before matching it with a job.
          </p>
        </div>
      ) : (
        <>
          <div className="paper job-match-form">
            <div className="job-form-heading">
              <span className="eyebrow">NEW JOB MATCH</span>
              <h2>Tell us about the opportunity.</h2>
              <p>Choose a resume and add the job details below.</p>
            </div>

            <div className="job-form-grid">
              <label className="job-field job-field-full">
                <span>Select resume</span>
                <select
                  value={resumeId}
                  onChange={(e) => {
                    setResumeId(e.target.value);
                    setResult(null);
                  }}
                >
                  {analyses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.file_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="job-field">
                <span>Job title</span>
                <input
                  type="text"
                  placeholder="e.g. Junior React Developer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </label>

              <label className="job-field">
                <span>Company <small>(optional)</small></span>
                <input
                  type="text"
                  placeholder="e.g. Google"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </label>

              <label className="job-field job-field-full">
                <span>Complete job description</span>
                <textarea
                  rows={10}
                  placeholder="Paste the complete job description here. Include responsibilities, required skills, qualifications and experience..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
                <small className="job-character-count">
                  {jobDescription.length} characters · Minimum 100
                </small>
              </label>
            </div>

            <p className="privacy job-privacy">
              <Lock size={15} />
              Your resume is compared with the job description. Suggestions
              will not invent skills or experience.
            </p>

            {error && <div className="error">{error}</div>}

            <button
              className="primary-button job-submit"
              onClick={analyzeMatch}
              disabled={
                busy ||
                !resumeId ||
                !jobTitle.trim() ||
                jobDescription.trim().length < 100
              }
            >
              {busy ? (
                <>
                  Analyzing your match...
                  <LoaderCircle className="spin" />
                </>
              ) : (
                <>
                  Analyze job match
                  <Sparkles />
                </>
              )}
            </button>
          </div>

          {result && (
            <section className="job-results">
              <div className="paper">
                <span className="eyebrow">YOUR MATCH REPORT</span>
                <h2>
                  {result.jobTitle || jobTitle}
                  {result.company ? ` · ${result.company}` : ""}
                </h2>

                <p className="privacy">
                  Resume analyzed: {result.resumeName || selectedResume?.file_name}
                </p>

                <h2>Compatibility score</h2>

                <div className="score-line">
                  <b>
                    {Math.min(100, Math.max(0, result.matchScore))}%
                  </b>
                  <div>
                    <div className="progress">
                      <span
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, result.matchScore)
                          )}%`,
                        }}
                      />
                    </div>
                    <small>Resume and job description alignment</small>
                  </div>
                </div>

                {result.verdict && (
                  <p><strong>{result.verdict}</strong></p>
                )}

                <p>{result.summary}</p>

                <p className="privacy">
                  This is an AI-generated estimate, not a hiring prediction
                  or guarantee.
                </p>
              </div>

              <div className="content-grid">
                <article className="paper">
                  <span className="eyebrow">YOUR ADVANTAGES</span>
                  <h2>Matching skills</h2>
                  {result.matchedSkills?.length ? (
                    <ul>
                      {result.matchedSkills.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No direct matches identified.</p>
                  )}
                </article>

                <article className="paper">
                  <span className="eyebrow">SKILL GAPS</span>
                  <h2>Skills not found in resume</h2>
                  {result.missingSkills?.length ? (
                    <ul>
                      {result.missingSkills.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No major gaps identified in this comparison.</p>
                  )}
                </article>

                <article className="paper">
                  <span className="eyebrow">STRENGTHS</span>
                  <h2>Relevant experience</h2>
                  {result.strengths?.length ? (
                    <ul>
                      {result.strengths.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No additional strengths identified.</p>
                  )}
                </article>

                <article className="paper">
                  <span className="eyebrow">IMPROVEMENT AREAS</span>
                  <h2>What to improve</h2>
                  {result.improvements?.length ? (
                    <ul>
                      {result.improvements.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No specific improvement areas identified.</p>
                  )}
                </article>

                <article className="paper">
                  <span className="eyebrow">NEXT STEPS</span>
                  <h2>Action plan</h2>
                  {result.actionPlan?.length ? (
                    <ul>
                      {result.actionPlan.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No additional action steps.</p>
                  )}
                </article>

                <article className="paper">
                  <span className="eyebrow">SKILL LANGUAGE</span>
                  <h2>Relevant keywords</h2>
                  {result.keywordSuggestions?.length ? (
                    <div className="tags">
                      {result.keywordSuggestions.map((item, i) => (
                        <span key={i}>{item}</span>
                      ))}
                    </div>
                  ) : (
                    <p>No additional keywords identified.</p>
                  )}
                </article>
              </div>

              <button
                className="secondary-button"
                onClick={() => {
                  setResult(null);
                  setError("");
                }}
              >
                Analyze another job <ArrowRight />
              </button>
            </section>
          )}
        </>
      )}
    </section>
  );
}

/* RESUME REPORT */

function Report({
  analysis,
  onBack,
}: {
  analysis: Analysis;
  onBack: () => void;
}) {
  const lines = (analysis.resume_text || "").split(
    /(?<=[.!?])\s+/
  );

  return (
    <section className="report">
      <button className="link-button" onClick={onBack}>
        ← Back to overview
      </button>

      <div className="report-head">
        <div>
          <span className="eyebrow">ANALYSIS REPORT</span>
          <h1>{analysis.file_name}</h1>
        </div>

        <div className="report-score">
          <b>{analysis.score}</b>
          <span>/100</span>
        </div>
      </div>

      <div className="report-grid">
        <article className="resume-document">
          <h2>Resume text</h2>

          {lines.map((line, index) => {
            const comment = analysis.comments?.find(
              (x) =>
                line.includes(x.line) ||
                x.line?.includes(line)
            );

            return (
              <div
                key={index}
                className={
                  comment
                    ? "resume-line highlighted"
                    : "resume-line"
                }
              >
                <span>{line}</span>

                {comment && (
                  <div className="margin-comment">
                    <small>{comment.label}</small>
                    <b>{comment.suggestion}</b>
                  </div>
                )}
              </div>
            );
          })}
        </article>

        <aside className="feedback">
          <h2>What's working</h2>

          <ul>
            {analysis.strengths?.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2>Opportunities</h2>

          <ul>
            {analysis.opportunities?.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2>Top keywords</h2>

          <div className="tags">
            {analysis.keywords?.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

/* SETTINGS */

function Settings({
  email,
  onDelete,
}: {
  email: string;
  onDelete: () => void;
}) {
  return (
    <section className="settings">
      <span className="eyebrow">SETTINGS</span>
      <h1>Your data, your choice.</h1>
      <p>{email}</p>

      <div className="paper">
        <h2>Privacy</h2>

        <p>
          Resume files are deleted from storage after analysis.
          Extracted text and feedback remain so you can revisit
          your results.
        </p>

        <button className="danger-button" onClick={onDelete}>
          <Trash2 />
          Delete my data
        </button>
      </div>
    </section>
  );
}
