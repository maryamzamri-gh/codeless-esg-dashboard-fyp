// ─────────────────────────────────────────────────────────────────────────────
// CODELESS ESG DASHBOARD — Backend Server
// Uses Google Gemini API (free tier) for all AI features
// Run: npm install  then  npm run dev
// ─────────────────────────────────────────────────────────────────────────────

const express = require("express");
const cors    = require("cors");
const fs      = require("fs");
const path    = require("path");

const app  = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "20mb" }));

// ── Load API key from .env file ───────────────────────────────────────────────
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, "utf-8").split("\n").forEach(line => {
    const [key, ...val] = line.split("=");
    if (key && val.length) process.env[key.trim()] = val.join("=").trim();
  });
}

// ── DATA STORE ────────────────────────────────────────────────────────────────
let dataset = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data", "esg_sample.json"), "utf-8")
);

let userConfig = { metric: "Energy (MWh)", chartType: "bar" };

// ── Gemini API helper ─────────────────────────────────────────────────────────
async function callGemini(prompt, imageBase64 = null, imageMimeType = null) {
  const API_KEY = process.env.GEMINI_API_KEY;
  if (!API_KEY) return null;

  const model = imageBase64 ? "gemini-1.5-flash" : "gemini-1.5-flash";
  const url   = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

  const parts = [];
  if (imageBase64) {
    parts.push({ inline_data: { mime_type: imageMimeType, data: imageBase64 } });
  }
  parts.push({ text: prompt });

  const body = { contents: [{ parts }] };

  const res  = await fetch(url, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });

  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

// ── GET /metrics ──────────────────────────────────────────────────────────────
app.get("/metrics", (req, res) => {
  res.json({ metrics: dataset.columns || [] });
});

// ── GET /dashboard ────────────────────────────────────────────────────────────
app.get("/dashboard", (req, res) => {
  const metric = req.query.metric || userConfig.metric;
  if (!dataset.data[metric])
    return res.status(400).json({ error: `Unknown metric: ${metric}` });
  res.json({
    metric,
    chartType: userConfig.chartType,
    labels:    dataset.labels,
    values:    dataset.data[metric],
  });
});

// ── POST /config ──────────────────────────────────────────────────────────────
app.post("/config", (req, res) => {
  const { metric, chartType } = req.body;
  if (metric)    userConfig.metric    = metric;
  if (chartType) userConfig.chartType = chartType;
  res.json({ message: "Config saved", config: userConfig });
});

// ── POST /data/upload ─────────────────────────────────────────────────────────
app.post("/data/upload", (req, res) => {
  const { labels, metrics, rows } = req.body;
  if (!labels || !metrics || !rows)
    return res.status(400).json({ error: "Missing fields" });
  dataset.labels  = labels;
  dataset.columns = metrics;
  dataset.data    = {};
  metrics.forEach(m => { dataset.data[m] = rows.map(r => r[m] ?? 0); });
  res.json({ message: "Dataset updated", rows: rows.length });
});

// ── POST /ai/extract-bill ─────────────────────────────────────────────────────
app.post("/ai/extract-bill", async (req, res) => {
  const { base64, mediaType } = req.body;
  if (!base64) return res.status(400).json({ error: "No file data" });

  const API_KEY = process.env.GEMINI_API_KEY;

  if (!API_KEY) {
    return res.json({
      demo: true,
      extracted: {
        month:   "Apr",
        metrics: { "Energy (MWh)": 0.118, "Water (m³)": 290, "Carbon Emissions (tCO2e)": 52 },
        message: "Demo mode — add GEMINI_API_KEY to .env for real bill reading",
      },
    });
  }

  try {
    const prompt = `You are an ESG data extraction assistant. Extract data from this utility bill image.
Return ONLY valid JSON with no markdown, no explanation, nothing else. Format:
{"month":"Apr","metrics":{"Energy (MWh)":0.118,"Water (m³)":310}}
Rules:
- Convert kWh to MWh by dividing by 1000
- Use the billing month from the bill
- Only include metrics clearly visible in the document
- If you cannot read the document clearly, return {"error":"unclear"}`;

    const text = await callGemini(prompt, base64, mediaType);

    if (!text) return res.status(500).json({ error: "No response from Gemini" });

    const clean = text.replace(/```json|```/g, "").trim();
    const extracted = JSON.parse(clean);

    if (extracted.error) {
      return res.json({ error: "Could not read document clearly. Try a clearer image." });
    }

    res.json({ extracted });
  } catch (err) {
    res.status(500).json({ error: "Bill extraction failed", detail: err.message });
  }
});

// ── POST /ai/insights ─────────────────────────────────────────────────────────
app.post("/ai/insights", async (req, res) => {
  const { dataText, mode } = req.body;
  const API_KEY = process.env.GEMINI_API_KEY;

  if (!API_KEY) {
    const demo = mode === "predict"
      ? `Based on current trend data, the following risks are identified for the next three to six months.\n\nEnergy consumption peaked in February at 140 MWh before declining in March. If the operational conditions that caused the February spike return, consumption could rise back to 135 to 145 MWh in April. Close monitoring is recommended.\n\nCarbon emissions are on a strong downward trajectory, declining by approximately 10 tCO2e per month. At this rate, emissions could reach 40 tCO2e by May 2026, which would be ahead of most annual sustainability targets.\n\nWater consumption shows a consistent 7 to 8 percent monthly reduction. If maintained, consumption could fall to approximately 240 m³ by May. However, seasonal factors in warmer months may reverse this trend.`
      : `Energy consumption showed a positive trend across the quarter, peaking at 140 MWh in February before declining to 130 MWh in March. This 7 percent month-on-month reduction suggests that operational efficiency measures implemented mid-quarter began to take effect.\n\nCarbon emissions demonstrated the strongest improvement across all tracked metrics, declining from 80 tCO2e in January to 60 tCO2e in March, a reduction of 25 percent. This trajectory suggests a meaningful improvement in the carbon intensity of operations.\n\nWater consumption followed a consistent downward trend, improving by approximately 14 percent from January to March. Overall, Q1 2026 shows meaningful improvement across all Environmental metrics.`;
    return res.json({ demo: true, text: demo });
  }

  try {
    const prompt = mode === "predict"
      ? `You are an ESG risk analyst. Based on this ESG trend data, predict what will happen in the next 3 to 6 months. Include specific quantified warnings with estimated months when metrics will hit thresholds. Write 3 to 4 paragraphs in plain English suitable for a non-technical sustainability manager. Do not use bullet points.\n\nData:\n${dataText}`
      : `You are an ESG sustainability analyst. Write a 3 to 4 paragraph plain-English narrative analysis of this ESG data. Explain what happened, what improved, what declined, and why it matters. Be specific with numbers. Write for a non-technical sustainability manager. Do not use bullet points.\n\nData:\n${dataText}`;

    const text = await callGemini(prompt);
    if (!text) return res.status(500).json({ error: "No response from Gemini" });
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: "AI insights failed", detail: err.message });
  }
});

// ── POST /ai/report ───────────────────────────────────────────────────────────
app.post("/ai/report", async (req, res) => {
  const { dataText } = req.body;
  const API_KEY = process.env.GEMINI_API_KEY;

  if (!API_KEY) {
    return res.json({
      demo: true,
      text: `**EXECUTIVE SUMMARY**\n\nThis report presents the ESG performance of the organization for Q1 2026. Overall, the organization demonstrated meaningful improvement across all tracked Environmental metrics, with energy consumption, carbon emissions, and water consumption recording positive trends. These results indicate that sustainability initiatives implemented in late 2025 are beginning to yield measurable outcomes.\n\n**ENVIRONMENTAL PERFORMANCE**\n\nEnergy consumption averaged 126 MWh per month across Q1 2026, peaking at 140 MWh in February before declining to 130 MWh in March. Carbon emissions showed the strongest improvement, declining from 80 tCO2e in January to 60 tCO2e in March, a reduction of 25 percent. Water consumption fell consistently from 350 m³ in January to 300 m³ in March, a 14 percent improvement.\n\n**SOCIAL PERFORMANCE**\n\nSafety incidents declined from three in January to zero in March, representing significant progress in workplace safety. Compliance scores improved consistently from 85 percent to 93 percent, indicating strengthening governance practices across the organization.\n\n**GOVERNANCE PERFORMANCE**\n\nCompliance scores improved consistently from 85 percent in January to 93 percent in March. This upward trend indicates effective implementation of compliance monitoring procedures throughout the quarter.\n\n**KEY RISKS AND RECOMMENDATIONS**\n\nThe primary risk is the potential for energy consumption to return to February levels if March operational improvements are not sustained. Documenting and standardizing these practices is recommended. Expanding Social metric coverage in future reporting periods will enable more complete ESG assessment.\n\n**CONCLUSION**\n\nQ1 2026 represents a strong quarter for ESG performance. The organization should build on this momentum by setting formal quarterly targets and continuing to report progress to stakeholders.`,
    });
  }

  try {
    const prompt = `Write a formal ESG board report using this data. Include these exact sections with bold headers:
**EXECUTIVE SUMMARY**
**ENVIRONMENTAL PERFORMANCE**
**SOCIAL PERFORMANCE**
**GOVERNANCE PERFORMANCE**
**KEY RISKS AND RECOMMENDATIONS**
**CONCLUSION**

Be specific with numbers from the data. Write in formal professional language suitable for C-suite executives. Each section should be one to two paragraphs.

Data:
${dataText}`;

    const text = await callGemini(prompt);
    if (!text) return res.status(500).json({ error: "No response from Gemini" });
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: "Report generation failed", detail: err.message });
  }
});

// ── ROOT ──────────────────────────────────────────────────────────────────────
app.get("/", (_req, res) => {
  const key = process.env.GEMINI_API_KEY;
  res.send(`
    <h2>Codeless ESG Dashboard API</h2>
    <p>Status: <strong style="color:${key?'green':'orange'}">${key?"LIVE — Gemini API connected":"DEMO MODE — no API key"}</strong></p>
    <ul>
      <li>GET  /metrics</li>
      <li>GET  /dashboard</li>
      <li>POST /config</li>
      <li>POST /data/upload</li>
      <li>POST /ai/extract-bill</li>
      <li>POST /ai/insights</li>
      <li>POST /ai/report</li>
    </ul>
  `);
});

app.listen(PORT, () => {
  const key = process.env.GEMINI_API_KEY;
  console.log(`\n✅  Backend running → http://localhost:${PORT}`);
  console.log(`    AI mode: ${key ? "LIVE (Gemini API connected)" : "DEMO MODE (add GEMINI_API_KEY to .env)"}\n`);
});
