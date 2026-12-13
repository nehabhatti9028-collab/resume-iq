
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Download,
  FileText,
  LoaderCircle,
  Sparkles,
  Lock,
  RefreshCw,
  Printer,
  Check,
  LayoutTemplate,
} from "lucide-react";

type Analysis = {
  id: string;
  file_name: string;
  resume_text: string;
};

type Props = {
  analyses: Analysis[];
};

type Template = "modern" | "minimal" | "executive";

type ResumeSection = {
  title: string;
  lines: string[];
};

type ParsedResume = {
  name: string;
  contact: string;
  intro: string[];
  sections: ResumeSection[];
};

const templates: {
  id: Template;
  name: string;
  description: string;
}[] = [
  {
    id: "modern",
    name: "Modern Professional",
    description: "Elegant emerald accents for technology roles.",
  },
  {
    id: "minimal",
    name: "Minimal ATS",
    description: "Clean monochrome design with simple formatting.",
  },
  {
    id: "executive",
    name: "Executive Tech",
    description: "Refined navy styling and strong typography.",
  },
];

const knownHeadings = [
  "PROFESSIONAL SUMMARY",
  "SUMMARY",
  "CAREER OBJECTIVE",
  "OBJECTIVE",
  "TECHNICAL SKILLS",
  "SKILLS",
  "CORE COMPETENCIES",
  "WORK EXPERIENCE",
  "EXPERIENCE",
  "INTERNSHIP EXPERIENCE",
  "INTERNSHIPS",
  "PROJECTS",
  "PERSONAL PROJECTS",
  "EDUCATION",
  "ACADEMIC DETAILS",
  "CERTIFICATIONS",
  "CERTIFICATES",
  "ACHIEVEMENTS",
  "POSITIONS OF RESPONSIBILITY",
  "LANGUAGES",
];

function normalizeHeading(value: string) {
  return value
    .replace(/[:：]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function isHeading(line: string) {
  const normalized = normalizeHeading(line);

  return (
    knownHeadings.includes(normalized) ||
    (line.length > 2 &&
      line.length < 45 &&
      line === line.toUpperCase() &&
      /[A-Z]/.test(line) &&
      !/[.!?]/.test(line))
  );
}

function parseResume(text: string): ParsedResume {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return { name: "", contact: "", intro: [], sections: [] };
  }

  const name = lines[0];
  let contact = "";
  let startIndex = 1;

  if (
    lines[1] &&
    (lines[1].includes("@") ||
      /\+?\d[\d\s-]{7,}/.test(lines[1]) ||
      /github|linkedin|portfolio|india/i.test(lines[1]))
  ) {
    contact = lines[1];
    startIndex = 2;
  }

  const intro: string[] = [];
  const sections: ResumeSection[] = [];
  let currentSection: ResumeSection | null = null;

  for (const line of lines.slice(startIndex)) {
    if (isHeading(line)) {
      currentSection = {
        title: normalizeHeading(line),
        lines: [],
      };
      sections.push(currentSection);
      continue;
    }

    if (currentSection) {
      currentSection.lines.push(line);
    } else {
      intro.push(line);
    }
  }

  return { name, contact, intro, sections };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function isBullet(line: string) {
  return /^[-•*▪◦]\s*/.test(line);
}

function cleanBullet(line: string) {
  return line.replace(/^[-•*▪◦]\s*/, "");
}

function isDateLine(line: string) {
  return /\b(19|20)\d{2}\b/.test(line) &&
    !line.includes("@");
}

function getTheme(template: Template) {
  if (template === "minimal") {
    return {
      accent: "#222222",
      soft: "#666666",
      heading: "#171717",
      border: "#d8d8d8",
      background: "#ffffff",
      font: "Arial, Helvetica, sans-serif",
    };
  }

  if (template === "executive") {
    return {
      accent: "#244b5a",
      soft: "#526b76",
      heading: "#183440",
      border: "#d8e0e4",
      background: "#ffffff",
      font: "Georgia, 'Times New Roman', serif",
    };
  }

  return {
    accent: "#19734f",
    soft: "#587469",
    heading: "#173d30",
    border: "#dce9e1",
    background: "#ffffff",
    font: "Arial, Helvetica, sans-serif",
  };
}

function renderLineHtml(line: string) {
  const safe = escapeHtml(cleanBullet(line));

  if (isBullet(line)) {
    return `<li>${safe}</li>`;
  }

  if (isDateLine(line)) {
    return `<p class="resume-date">${safe}</p>`;
  }

  if (line.includes(":")) {
    const splitAt = line.indexOf(":");
    const label = escapeHtml(line.slice(0, splitAt + 1));
    const value = escapeHtml(line.slice(splitAt + 1).trim());

    return `<p class="resume-skill"><strong>${label}</strong> ${value}</p>`;
  }

  if (
    line.includes("|") ||
    line.includes(" — ") ||
    line.includes(" – ") ||
    line.includes(" - ")
  ) {
    return `<p class="resume-entry-title">${safe}</p>`;
  }

  return `<p class="resume-line">${safe}</p>`;
}

function buildResumeHtml(
  resume: ParsedResume,
  template: Template,
  jobTitle: string
) {
  const theme = getTheme(template);

  const sectionsHtml = resume.sections
    .map((section) => {
      const content = section.lines
        .map(renderLineHtml)
        .join("");

      return `
        <section class="resume-section">
          <h2>${escapeHtml(section.title)}</h2>
          <div class="resume-section-content">${content}</div>
        </section>
      `;
    })
    .join("");

  const introHtml = resume.intro
    .map((line) => `<p class="resume-line">${escapeHtml(line)}</p>`)
    .join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${escapeHtml(jobTitle || "Professional Resume")}</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 25px;
            background: #e9edf0;
            color: #252b29;
            font-family: ${theme.font};
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .resume-page {
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
            padding: 18mm 19mm;
            background: ${theme.background};
            border-top: ${template === "minimal" ? "none" : `7px solid ${theme.accent}`};
            box-shadow: 0 8px 35px rgba(0,0,0,.12);
          }

          .resume-header {
            padding-bottom: 17px;
            margin-bottom: 20px;
            border-bottom: 1px solid ${theme.border};
          }

          .resume-name {
            margin: 0 0 9px;
            color: ${theme.heading};
            font-size: 25pt;
            line-height: 1.15;
            font-weight: 800;
            letter-spacing: .3px;
            overflow-wrap: anywhere;
          }

          .resume-contact {
            margin: 0;
            color: ${theme.soft};
            font-size: 9pt;
            line-height: 1.7;
            overflow-wrap: anywhere;
          }

          .resume-intro {
            margin-bottom: 20px;
          }

          .resume-section {
            margin: 0 0 18px;
            break-inside: auto;
            page-break-inside: auto;
          }

          .resume-section h2 {
            margin: 0 0 10px;
            padding-bottom: 6px;
            color: ${theme.accent};
            font-family: Arial, sans-serif;
            font-size: 10.5pt;
            line-height: 1.3;
            font-weight: 800;
            letter-spacing: 1px;
            text-transform: uppercase;
            border-bottom: 1.5px solid ${theme.border};
            break-after: avoid;
            page-break-after: avoid;
          }

          .resume-section-content {
            font-size: 9.5pt;
            line-height: 1.55;
            overflow-wrap: anywhere;
          }

          .resume-line {
            margin: 0 0 5px;
            font-size: 9.5pt;
            line-height: 1.55;
            overflow-wrap: anywhere;
          }

          .resume-entry-title {
            margin: 11px 0 4px;
            color: ${theme.heading};
            font-size: 10pt;
            font-weight: 700;
            line-height: 1.4;
            break-after: avoid;
            page-break-after: avoid;
          }

          .resume-date {
            margin: 2px 0 5px;
            color: ${theme.soft};
            font-size: 8.7pt;
            font-weight: 600;
          }

          .resume-skill {
            margin: 0 0 5px;
            font-size: 9.3pt;
            line-height: 1.5;
          }

          .resume-skill strong {
            color: ${theme.heading};
          }

          ul {
            margin: 4px 0 9px;
            padding-left: 18px;
          }

          li {
            margin-bottom: 4px;
            padding-left: 2px;
            font-size: 9.3pt;
            line-height: 1.5;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          @page {
            size: A4;
            margin: 0;
          }

          @media print {
            body {
              padding: 0;
              background: white;
            }

            .resume-page {
              width: 210mm;
              min-height: 297mm;
              margin: 0;
              box-shadow: none;
            }
          }
        </style>
      </head>

      <body>
        <main class="resume-page">
          <header class="resume-header">
            <h1 class="resume-name">${escapeHtml(resume.name)}</h1>
            ${resume.contact
              ? `<p class="resume-contact">${escapeHtml(resume.contact)}</p>`
              : ""}
          </header>

          ${introHtml ? `<div class="resume-intro">${introHtml}</div>` : ""}

          ${sectionsHtml}
        </main>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
        </script>
      </body>
    </html>
  `;
}

function ResumePreview({
  resume,
  template,
}: {
  resume: ParsedResume;
  template: Template;
}) {
  const theme = getTheme(template);

  return (
    <div
      className="mx-auto min-h-[1123px] w-full max-w-[794px] bg-white px-8 py-10 text-left shadow-2xl sm:px-14 sm:py-14"
      style={{
        color: "#252b29",
        fontFamily: theme.font,
        borderTop:
          template === "minimal"
            ? "none"
            : `7px solid ${theme.accent}`,
      }}
    >
      <header
        className="mb-6 border-b pb-5"
        style={{ borderColor: theme.border }}
      >
        <h1
          className="mb-2 break-words text-2xl font-extrabold sm:text-3xl"
          style={{ color: theme.heading }}
        >
          {resume.name}
        </h1>

        {resume.contact && (
          <p
            className="break-words text-xs leading-6"
            style={{ color: theme.soft }}
          >
            {resume.contact}
          </p>
        )}
      </header>

      {resume.intro.length > 0 && (
        <div className="mb-6 space-y-2">
          {resume.intro.map((line, index) => (
            <p
              key={index}
              className="break-words text-[13px] leading-6 text-gray-700"
            >
              {line}
            </p>
          ))}
        </div>
      )}

      {resume.sections.map((section, sectionIndex) => (
        <section key={`${section.title}-${sectionIndex}`} className="mb-6">
          <h2
            className="mb-3 border-b pb-2 text-[12px] font-extrabold tracking-[1.5px]"
            style={{
              color: theme.accent,
              borderColor: theme.border,
            }}
          >
            {section.title}
          </h2>

          <div className="space-y-1">
            {section.lines.map((line, index) => {
              if (isBullet(line)) {
                return (
                  <div
                    key={index}
                    className="flex gap-2 pl-1 text-[12px] leading-[1.65] text-gray-700"
                  >
                    <span style={{ color: theme.accent }}>•</span>
                    <span className="min-w-0 break-words">
                      {cleanBullet(line)}
                    </span>
                  </div>
                );
              }

              if (isDateLine(line)) {
                return (
                  <p
                    key={index}
                    className="text-[11px] font-semibold"
                    style={{ color: theme.soft }}
                  >
                    {line}
                  </p>
                );
              }

              if (line.includes(":")) {
                const splitAt = line.indexOf(":");

                return (
                  <p
                    key={index}
                    className="break-words text-[12px] leading-[1.65] text-gray-700"
                  >
                    <strong style={{ color: theme.heading }}>
                      {line.slice(0, splitAt + 1)}
                    </strong>{" "}
                    {line.slice(splitAt + 1).trim()}
                  </p>
                );
              }

              const isTitle =
                line.includes("|") ||
                line.includes(" — ") ||
                line.includes(" – ") ||
                line.includes(" - ");

              return (
                <p
                  key={index}
                  className={`break-words text-[12px] leading-[1.65] ${
                    isTitle
                      ? "mb-1 mt-3 font-bold"
                      : "text-gray-700"
                  }`}
                  style={isTitle ? { color: theme.heading } : undefined}
                >
                  {line}
                </p>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function ResumeBuilder({ analyses }: Props) {
  const [resumeId, setResumeId] = useState(analyses[0]?.id || "");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [generatedResume, setGeneratedResume] = useState("");
  const [template, setTemplate] = useState<Template>("modern");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const parsedResume = useMemo(
    () => parseResume(generatedResume),
    [generatedResume]
  );

  useEffect(() => {
    if (!analyses.length) {
      setResumeId("");
      return;
    }

    if (!analyses.some((item) => item.id === resumeId)) {
      setResumeId(analyses[0].id);
    }
  }, [analyses, resumeId]);

  async function generateResume() {
    setError("");
    setNotice("");

    if (!resumeId) {
      setError("Please select a resume first.");
      return;
    }

    if (!jobTitle.trim()) {
      setError("Please enter the job title.");
      return;
    }

    if (jobDescription.trim().length < 100) {
      setError("Please enter at least 100 characters.");
      return;
    }

    if (jobDescription.length > 10000) {
      setError("Maximum 10,000 characters allowed.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/build-resume", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resumeId,
          jobTitle: jobTitle.trim(),
          company: company.trim(),
          jobDescription: jobDescription.trim(),
        }),
      });

      const responseText = await response.text();
      let data: any;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Invalid server response (${response.status}). Check terminal.`
        );
      }

      if (!response.ok) {
        throw new Error(data?.error || "Resume generation failed.");
      }

      if (!data?.resume || typeof data.resume !== "string") {
        throw new Error("AI did not return a valid resume.");
      }

      setGeneratedResume(data.resume);
      setNotice("Your tailored resume has been generated.");
    } catch (err: any) {
      console.error("RESUME BUILDER ERROR:", err);
      setError(err?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function exportPDF() {
    if (!generatedResume.trim()) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      setError("Please allow pop-ups to export your resume.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(
      buildResumeHtml(parsedResume, template, jobTitle)
    );
    printWindow.document.close();
  }

  function downloadText() {
    if (!generatedResume.trim()) return;

    const blob = new Blob([generatedResume], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${
      jobTitle.trim().replace(/[^a-z0-9]/gi, "-") || "tailored"
    }-resume.txt`;

    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="dashboard space-y-6">
      <div className="welcome">
        <div>
          <span className="eyebrow">AI CAREER INTELLIGENCE</span>
          <h1>Build your next resume.</h1>
          <p>
            Create a job-specific resume using your real skills,
            projects and experience.
          </p>
        </div>
      </div>

      {analyses.length === 0 ? (
        <div className="empty-state">
          <FileText />
          <h2>Start with an analyzed resume.</h2>
          <p>
            Upload and analyze your existing resume before creating
            a tailored version.
          </p>
        </div>
      ) : (
        <>
          <div className="paper">
            <div className="job-form-heading">
              <span className="eyebrow">01 — SOURCE RESUME</span>
              <h2>Choose your starting point.</h2>
              <p>Your existing resume is the source of truth.</p>
            </div>

            <div className="job-form-grid">
              <label className="job-field job-field-full">
                <span>Select analyzed resume</span>
                <select
                  value={resumeId}
                  onChange={(event) => {
                    setResumeId(event.target.value);
                    setGeneratedResume("");
                    setError("");
                    setNotice("");
                  }}
                >
                  {analyses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.file_name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="paper">
            <div className="job-form-heading">
              <span className="eyebrow">02 — TARGET OPPORTUNITY</span>
              <h2>Where do you want to apply?</h2>
              <p>Enter the job details to tailor your resume.</p>
            </div>

            <div className="job-form-grid">
              <label className="job-field">
                <span>Job title</span>
                <input
                  value={jobTitle}
                  onChange={(event) => setJobTitle(event.target.value)}
                  placeholder="e.g. Junior Java Developer"
                />
              </label>

              <label className="job-field">
                <span>Company (optional)</span>
                <input
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                  placeholder="e.g. Microsoft"
                />
              </label>

              <label className="job-field job-field-full">
                <div className="flex items-center justify-between gap-3">
                  <span>Job description</span>
                  <span className="text-xs text-white/50">
                    {jobDescription.length.toLocaleString()} / 10,000
                  </span>
                </div>

                <textarea
                  rows={9}
                  maxLength={10000}
                  value={jobDescription}
                  onChange={(event) => setJobDescription(event.target.value)}
                  placeholder="Paste the complete job description here..."
                />

                <small className="job-character-count">
                  Minimum 100 · Maximum 10,000 characters
                </small>
              </label>
            </div>

            <p className="privacy">
              <Lock size={15} />
              Your original experience and qualifications will be preserved.
            </p>

            {error && <div className="error">{error}</div>}
            {notice && <div className="notice">{notice}</div>}

            <button
              className="primary-button job-submit"
              onClick={generateResume}
              disabled={
                busy ||
                !resumeId ||
                !jobTitle.trim() ||
                jobDescription.trim().length < 100
              }
            >
              {busy ? (
                <>
                  Building your resume...
                  <LoaderCircle className="spin" />
                </>
              ) : (
                <>
                  Generate tailored resume
                  <Sparkles />
                </>
              )}
            </button>
          </div>

          {generatedResume && (
            <>
              <div className="paper">
                <div className="job-form-heading">
                  <span className="eyebrow">03 — DESIGN YOUR RESUME</span>
                  <h2>Choose your template.</h2>
                  <p>
                    Switch between layouts. Your resume content stays the same.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {templates.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTemplate(item.id)}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        template === item.id
                          ? "border-[#68e0aa] bg-[#68e0aa]/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/30"
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <LayoutTemplate
                          className={
                            template === item.id
                              ? "text-[#68e0aa]"
                              : "text-white/50"
                          }
                        />
                        {template === item.id && (
                          <Check className="text-[#68e0aa]" size={18} />
                        )}
                      </div>

                      <div className="mb-4 rounded-lg bg-white p-3">
                        <div
                          className="mb-3 h-2 w-1/2"
                          style={{
                            background:
                              item.id === "minimal"
                                ? "#333333"
                                : item.id === "executive"
                                ? "#244b5a"
                                : "#19734f",
                          }}
                        />
                        <div className="mb-2 h-1 w-full bg-gray-200" />
                        <div className="mb-2 h-1 w-4/5 bg-gray-200" />
                        <div className="mt-4 h-1 w-1/3 bg-gray-400" />
                        <div className="mt-2 h-1 w-full bg-gray-200" />
                        <div className="mt-2 h-1 w-5/6 bg-gray-200" />
                      </div>

                      <strong className="block text-sm">{item.name}</strong>
                      <span className="mt-1 block text-xs text-white/50">
                        {item.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="paper space-y-5">
                <div className="section-head">
                  <div>
                    <span className="eyebrow">04 — LIVE RESUME</span>
                    <h2>Professional preview.</h2>
                  </div>
                </div>

                <p className="privacy">
                  <Lock size={15} />
                  Review all details before applying.
                </p>

                <label className="job-field job-field-full">
                  <span>Edit original resume text</span>
                  <textarea
                    className="generated-resume-editor"
                    rows={22}
                    value={generatedResume}
                    onChange={(event) =>
                      setGeneratedResume(event.target.value)
                    }
                    spellCheck
                  />
                </label>

                <div className="flex flex-wrap gap-3">
                  <button
                    className="primary-button"
                    onClick={exportPDF}
                  >
                    <Printer size={17} />
                    Export / Save as PDF
                  </button>

                  <button
                    className="secondary-button"
                    onClick={downloadText}
                  >
                    <Download size={17} />
                    Download TXT
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0b1017] p-3 sm:p-5">
                  <div className="mb-4 flex items-center gap-2 text-sm text-[#68e0aa]">
                    <FileText size={17} />
                    {template.toUpperCase()} · A4 PREVIEW
                  </div>

                  <ResumePreview
                    resume={parsedResume}
                    template={template}
                  />
                </div>

                <div className="tags">
                  <span>
                    <FileText size={14} />
                    Editable resume
                  </span>
                  <span>
                    <Lock size={14} />
                    Verify before applying
                  </span>
                </div>

                <button
                  className="secondary-button"
                  onClick={generateResume}
                  disabled={busy}
                >
                  <RefreshCw size={16} />
                  Generate again
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
