const fs = require("fs");
const pdfParse = require("pdf-parse"); // ✅ works with pdf-parse@1.1.1

let OpenAI = null;
try {
  OpenAI = require("openai").OpenAI;
} catch {}

function labelFromScore(score) {
  if (score >= 80) return "Strong";
  if (score >= 60) return "Good";
  if (score >= 40) return "Average";
  return "Weak";
}

async function extractPdfText(filePath) {
  const buffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(buffer); // ✅ now this is a function
  return (parsed.text || "").slice(0, 6000);
}

function fallbackScore(resumeText, jobText) {
  const tokens = (s) =>
    (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

  const r = new Set(tokens(resumeText));
  const j = tokens(jobText);

  let hit = 0;
  for (const t of j) if (r.has(t)) hit++;

  const ratio = j.length ? hit / j.length : 0;
  const score = Math.max(10, Math.min(95, Math.round(ratio * 100)));
  return score;
}

async function scoreResume({ resumePath, jobDescription }) {
  const resumeText = await extractPdfText(resumePath);

  if (process.env.OPENAI_API_KEY && OpenAI) {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const prompt = `
You are an HR assistant. Score the resume from 0 to 100 for the job.
Return ONLY JSON: {"score": number, "reasons": ["...","..."]}

JOB:
${jobDescription}

RESUME:
${resumeText}
`.trim();

    try {
      const resp = await client.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: prompt,
      });

      const text = resp.output_text || "";
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const obj = JSON.parse(jsonMatch[0]);
        const score = Math.max(0, Math.min(100, Number(obj.score || 0)));
        return { score, label: labelFromScore(score) };
      }
    } catch {
      // fallback
    }
  }

  const score = fallbackScore(resumeText, jobDescription);
  return { score, label: labelFromScore(score) };
}

module.exports = { scoreResume };
