
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function getArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function parseAIResponse(raw: string) {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1) {
    throw new Error("AI returned an invalid report.");
  }

  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  const score = Number(parsed.matchScore);

  return {
    matchScore: Number.isFinite(score)
      ? Math.max(0, Math.min(100, Math.round(score)))
      : 0,

    verdict:
      typeof parsed.verdict === "string"
        ? parsed.verdict
        : "Resume match analysis",

    summary:
      typeof parsed.summary === "string"
        ? parsed.summary
        : "Your resume has been compared with the job description.",

    matchedSkills: getArray(parsed.matchedSkills),
    missingSkills: getArray(parsed.missingSkills),
    strengths: getArray(parsed.strengths),
    improvements: getArray(parsed.improvements),
    keywordSuggestions: getArray(parsed.keywordSuggestions),
    actionPlan: getArray(parsed.actionPlan),
  };
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is missing. Check .env.local." },
        { status: 500 }
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to use Job Matcher." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const {
      resumeId,
      jobDescription,
      jobTitle = "",
      company = "",
    } = body;

    if (
      typeof resumeId !== "string" ||
      typeof jobDescription !== "string"
    ) {
      return NextResponse.json(
        { error: "Please select a resume and enter a job description." },
        { status: 400 }
      );
    }

    const description = jobDescription.trim();

    if (description.length < 100) {
      return NextResponse.json(
        { error: "Job description must contain at least 100 characters." },
        { status: 400 }
      );
    }

    if (description.length > 10000) {
      return NextResponse.json(
        { error: "Job description cannot exceed 10,000 characters." },
        { status: 400 }
      );
    }

    const { data: resume, error: resumeError } = await supabase
      .from("resume_analyses")
      .select("id, file_name, resume_text")
      .eq("id", resumeId)
      .eq("user_id", user.id)
      .single();

    if (resumeError || !resume?.resume_text) {
      return NextResponse.json(
        { error: "Selected resume was not found. Please upload it again." },
        { status: 404 }
      );
    }

    const resumeText = String(resume.resume_text).trim();

    if (resumeText.length < 80) {
      return NextResponse.json(
        { error: "Selected resume does not contain enough readable text." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are ResumeIQ, an honest career intelligence assistant.

Compare the candidate's resume with the job description.

Rules:
- Never invent skills, projects or experience.
- Use only evidence present in the resume.
- Treat unmentioned skills as not demonstrated, not definitely absent.
- Give realistic and practical suggestions.
- Never guarantee hiring or interviews.
- Match score is an approximate document alignment estimate.
- Return ONLY valid JSON. No markdown.

JOB TITLE:
${String(jobTitle).slice(0, 200) || "Not provided"}

COMPANY:
${String(company).slice(0, 200) || "Not provided"}

RESUME:
${resumeText.slice(0, 25000)}

JOB DESCRIPTION:
${description}

Return exactly this JSON structure:

{
  "matchScore": 0,
  "verdict": "Short match assessment",
  "summary": "Honest comparison",
  "matchedSkills": [],
  "missingSkills": [],
  "strengths": [],
  "improvements": [],
  "keywordSuggestions": [],
  "actionPlan": []
}

Keep lists specific and concise.
Use empty arrays when there is no evidence.
`;

    let raw = "";
    let lastError: unknown;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: prompt,
        });

        raw = response.text || "";

        if (!raw.trim()) {
          throw new Error("Gemini returned an empty response.");
        }

        lastError = null;
        break;
      } catch (error: any) {
        lastError = error;

        const message = String(error?.message || "").toLowerCase();

        const temporary =
          message.includes("503") ||
          message.includes("429") ||
          message.includes("500") ||
          message.includes("502") ||
          message.includes("504") ||
          message.includes("high demand") ||
          message.includes("unavailable") ||
          message.includes("overloaded");

        if (!temporary || attempt === 2) break;

        await new Promise((resolve) =>
          setTimeout(resolve, 1200 * (attempt + 1))
        );
      }
    }

    if (lastError) {
      console.error("GEMINI JOB MATCH ERROR:", lastError);

      return NextResponse.json(
        {
          error:
            "AI service is temporarily unavailable. Please try again.",
        },
        { status: 502 }
      );
    }

    const result = parseAIResponse(raw);

    return NextResponse.json(
      {
        ...result,
        resumeId: resume.id,
        resumeName: resume.file_name,
        jobTitle,
        company,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("MATCH JOB API ERROR:", error);

    return NextResponse.json(
      {
        error: "Unable to analyze this job right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
