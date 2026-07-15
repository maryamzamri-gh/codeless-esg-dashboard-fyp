import React, { useState, useEffect, useCallback } from "react";
import { Bar, Line } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend, Filler,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler);

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const API = "http://localhost:4000";

const CATS = {
  E: { label: "Environmental", color: "#1a9d6c", metrics: ["Energy (MWh)", "Water (m³)", "Carbon Emissions (tCO2e)", "Waste Generated (kg)", "Fuel Consumption (L)", "Renewable Energy (%)"] },
  S: { label: "Social",        color: "#2a78d6", metrics: ["Safety Incidents", "Training Hours", "Diversity Score (%)", "Employee Turnover (%)", "Community Investment (RM)", "Health Score"] },
  G: { label: "Governance",    color: "#4a3aa7", metrics: ["Compliance Score (%)", "Risk Rating", "Board Diversity (%)", "Audit Findings", "Policy Violations", "ESG Disclosure Score"] },
};

const PALETTE = ["#2a78d6","#1a9d6c","#d98e2b","#4a3aa7","#d3473f","#0e9488","#e87ba4","#6b7a99"];
const mColor  = (m, metrics) => PALETTE[metrics.indexOf(m) % PALETTE.length] || "#2a78d6";

// ─── STYLES ──────────────────────────────────────────────────────────────────
const S = {
  shell:     { display:"flex", minHeight:"100vh", fontFamily:"Inter, sans-serif", background:"#f2f4f9" },
  sidebar:   { width:200, background:"linear-gradient(170deg,#0a1f44,#10295c)", padding:"24px 12px", display:"flex", flexDirection:"column", gap:2, flexShrink:0 },
  brand:     { padding:"0 8px 20px", borderBottom:"0.5px solid rgba(255,255,255,0.08)", marginBottom:10 },
  brandName: { fontFamily:"Poppins,sans-serif", fontWeight:700, fontSize:13, color:"#fff", letterSpacing:0.3 },
  brandSub:  { fontSize:10, color:"#7c8eb8", marginTop:2 },
  navSec:    { fontSize:9, color:"#4a5878", textTransform:"uppercase", letterSpacing:0.8, padding:"10px 8px 4px", fontWeight:600 },
  nav:       (active) => ({ display:"flex", alignItems:"center", gap:8, padding:"9px 10px", borderRadius:6, cursor:"pointer", color: active ? "#fff" : "#9fb3d8", fontSize:12.5, fontWeight: active ? 600 : 400, background: active ? "rgba(255,255,255,0.09)" : "transparent", borderLeft: active ? "2.5px solid #d98e2b" : "2.5px solid transparent", transition:"all 0.1s" }),
  navDot:    (active) => ({ width:5, height:5, borderRadius:"50%", background: active ? "#d98e2b" : "currentColor", opacity: active ? 1 : 0.4, flexShrink:0 }),
  foot:      { marginTop:"auto", padding:"12px 8px 0", fontSize:9.5, color:"#3a4d6a", lineHeight:1.6, borderTop:"0.5px solid rgba(255,255,255,0.06)" },
  main:      { flex:1, padding:"24px 28px 60px", overflowY:"auto", minWidth:0 },
  topBar:    { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18, flexWrap:"wrap", gap:10 },
  title:     { fontFamily:"Poppins,sans-serif", fontSize:19, fontWeight:700, color:"#0a1f44", marginBottom:2 },
  subtitle:  { fontSize:12, color:"#5c6786" },
  badge:     (color="#d98e2b", tc="#3a2400") => ({ fontSize:10, fontWeight:600, padding:"4px 10px", borderRadius:20, background:color, color:tc }),
  tabs:      { display:"flex", borderBottom:"0.5px solid #e2e7f2", marginBottom:18 },
  tab:       (active) => ({ padding:"9px 16px", fontSize:12.5, fontWeight:600, color: active ? "#0a1f44" : "#5c6786", cursor:"pointer", border:"none", borderBottom: active ? "2.5px solid #d98e2b" : "2.5px solid transparent", background:"none", fontFamily:"Inter,sans-serif", display:"flex", alignItems:"center", gap:6 }),
  tabNum:    (active, done) => ({ width:17, height:17, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:700, color:"#fff", background: done ? "#1a9d6c" : active ? "#d98e2b" : "#ccc", flexShrink:0 }),
  panel:     { background:"#fff", border:"0.5px solid #e2e7f2", borderRadius:12, padding:"16px 18px", marginBottom:14 },
  pLabel:    { fontSize:11, fontWeight:600, color:"#5c6786", textTransform:"uppercase", letterSpacing:0.4, marginBottom:3 },
  pHint:     { fontSize:12, color:"#5c6786", marginBottom:12 },
  catGrid:   { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:12 },
  cat:       (active) => ({ border: active ? "1.5px solid #d98e2b" : "0.5px solid #e2e7f2", borderRadius:8, padding:"10px 12px", cursor:"pointer", background: active ? "#fffaf0" : "#fff", transition:"all 0.1s" }),
  chips:     { display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 },
  chip:      (active) => ({ padding:"4px 10px", borderRadius:14, fontSize:11, fontWeight:600, cursor:"pointer", border: active ? "0.5px solid #0a1f44" : "0.5px solid #e2e7f2", color: active ? "#fff" : "#5c6786", background: active ? "#0a1f44" : "#fff", transition:"all 0.1s" }),
  tblWrap:   { overflowX:"auto", marginBottom:12 },
  table:     { width:"100%", borderCollapse:"collapse", fontSize:12.5 },
  th:        { background:"#0a1f44", color:"#fff", textAlign:"left", padding:"8px 10px", fontSize:10.5, fontWeight:600, textTransform:"uppercase", letterSpacing:0.3, whiteSpace:"nowrap" },
  td:        { borderBottom:"0.5px solid #e2e7f2", padding:0 },
  tdInput:   { width:"100%", border:"none", padding:"8px 10px", fontSize:12.5, fontFamily:"Inter,sans-serif", background:"transparent", color:"#0f1c35", outline:"none", minWidth:70 },
  rowActs:   { display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" },
  btn:       (type="ghost") => {
    const map = { ghost:["#eef1f8","#0a1f44"], gold:["#d98e2b","#3a2400"], navy:["#0a1f44","#fff"], ai:["#4a3aa7","#fff"], green:["#1a9d6c","#fff"], red:["#fff","#d3473f"] };
    const [bg, tc] = map[type] || map.ghost;
    return { border: type==="red" ? "1px solid #d3473f" : "none", borderRadius:7, padding:"7px 15px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"Inter,sans-serif", background:bg, color:tc, transition:"opacity 0.1s" };
  },
  uploadZone:{ border:"1.5px dashed #c5cfe8", borderRadius:8, padding:18, textAlign:"center", cursor:"pointer", transition:"all 0.1s", marginBottom:10 },
  upIcon:    { fontSize:24, marginBottom:6, color:"#5c6786" },
  kpiGrid:   { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:10, marginBottom:16 },
  kpi:       (sel) => ({ background:"#fff", border: sel ? "1.5px solid #d98e2b" : "0.5px solid #e2e7f2", borderRadius:12, padding:"13px 15px", cursor:"pointer", position:"relative", overflow:"hidden", transition:"all 0.12s" }),
  kpiPill:   (good) => ({ fontSize:9.5, fontWeight:700, padding:"2px 7px", borderRadius:10, color:"#fff", display:"inline-block", marginBottom:5, background: good ? "#1a9d6c" : "#d98a1f" }),
  kpiName:   { fontSize:10.5, color:"#5c6786", fontWeight:600, textTransform:"uppercase", letterSpacing:0.3, marginBottom:3 },
  kpiNum:    { fontFamily:"Poppins,sans-serif", fontSize:22, fontWeight:800, color:"#0a1f44", lineHeight:1 },
  kpiUnit:   { fontSize:10, color:"#5c6786", marginTop:2 },
  cGrid:     { display:"grid", gridTemplateColumns:"1.4fr 1fr", gap:14 },
  seg:       { display:"flex", gap:3, background:"#eef1f8", padding:3, borderRadius:7, width:"fit-content", marginBottom:10, border:"0.5px solid #e2e7f2" },
  segBtn:    (active) => ({ border:"none", background: active ? "#0a1f44" : "transparent", padding:"5px 12px", borderRadius:5, fontSize:11.5, fontWeight:600, color: active ? "#fff" : "#5c6786", cursor:"pointer", fontFamily:"Inter,sans-serif" }),
  console:   { background:"#0a1f44", borderRadius:10, padding:"14px 16px", fontFamily:"'JetBrains Mono',monospace", fontSize:11.5, color:"#cfe0ff", marginBottom:12 },
  cTitle:    { color:"#9fb3e8", fontFamily:"Inter,sans-serif", fontSize:10, textTransform:"uppercase", letterSpacing:0.5, marginBottom:8, fontWeight:600 },
  cKey:      { color:"#f4c570" },
  cVal:      { color:"#8df0c0" },
  cTs:       { color:"#4a5878", fontSize:10, marginTop:6 },
  iBox:      (type) => { const map={past:["#f0f4ff","#d4c8f0"],future:["#fff8f0","#f0d4a0"],rep:["#f0fff8","#a0d4c0"]}; const [bg,bc]=map[type]||map.past; return { borderRadius:10, padding:"14px 16px", marginBottom:12, background:bg, border:`0.5px solid ${bc}` }; },
  iHead:     { fontSize:12.5, fontWeight:700, color:"#0f1c35", marginBottom:8, display:"flex", alignItems:"center", gap:6 },
  iBody:     { fontSize:12.5, color:"#0f1c35", lineHeight:1.75 },
  dots:      { display:"inline-flex", gap:4 },
  repHead:   { fontFamily:"Poppins,sans-serif", fontSize:15, fontWeight:700, color:"#0a1f44", marginBottom:3 },
  repMeta:   { fontSize:11, color:"#5c6786", marginBottom:14, paddingBottom:10, borderBottom:"0.5px solid #e2e7f2" },
  repSec:    { fontWeight:700, color:"#0a1f44", fontSize:13, marginTop:14, marginBottom:5 },
  repPara:   { fontSize:12.5, color:"#0f1c35", lineHeight:1.75, marginBottom:8 },
};

// ─── LOADING DOTS ─────────────────────────────────────────────────────────────
const Dots = () => (
  <span style={S.dots}>
    {[0,1,2].map(i => (
      <span key={i} style={{ width:6, height:6, borderRadius:"50%", background:"#5c6786", display:"inline-block",
        animation:"esgbounce 0.8s infinite", animationDelay:`${i*0.15}s` }} />
    ))}
    <style>{`@keyframes esgbounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}}`}</style>
  </span>
);

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activeNav,  setActiveNav]  = useState("input");
  const [activeTab,  setActiveTab]  = useState("t1");
  const [tabDone,    setTabDone]    = useState({});
  const [cat,        setCat]        = useState("E");
  const [selMetrics, setSelMetrics] = useState(["Energy (MWh)", "Water (m³)", "Carbon Emissions (tCO2e)"]);
  const [customIn,   setCustomIn]   = useState("");
  const [customList, setCustomList] = useState([]);
  const [rows,       setRows]       = useState([
    { month:"Jan", "Energy (MWh)":120, "Water (m³)":350, "Carbon Emissions (tCO2e)":80, "Safety Incidents":2, "Compliance Score (%)":88 },
    { month:"Feb", "Energy (MWh)":140, "Water (m³)":320, "Carbon Emissions (tCO2e)":75, "Safety Incidents":1, "Compliance Score (%)":90 },
    { month:"Mar", "Energy (MWh)":130, "Water (m³)":300, "Carbon Emissions (tCO2e)":60, "Safety Incidents":0, "Compliance Score (%)":93 },
  ]);
  const [metric,     setMetric]     = useState("Energy (MWh)");
  const [chartType,  setChartType]  = useState("bar");
  const [lastSaved,  setLastSaved]  = useState("just now");
  const [upStatus,   setUpStatus]   = useState("");
  const [insightOut, setInsightOut] = useState(null);
  const [insightLoad,setInsightLoad]= useState(false);
  const [reportOut,  setReportOut]  = useState(null);
  const [reportLoad, setReportLoad] = useState(false);
  const [mainChart,  setMainChart]  = useState(null);
  const [cmpChart,   setCmpChart]   = useState(null);

  // ── navigation ──────────────────────────────────────────────────────────────
  const goTab = (tab) => {
    setActiveTab(tab);
    setActiveNav({ t1:"input", t2:"dashboard", t3:"insights", t4:"report" }[tab] || "input");
  };

  const goNav = (nav) => {
    setActiveNav(nav);
    const map = { input:"t1", dashboard:"t2", insights:"t3", predict:"t3", report:"t4" };
    const tab = map[nav] || "t1";
    setActiveTab(tab);
    if (nav === "insights") setTimeout(() => runInsights(false), 150);
    if (nav === "predict")  setTimeout(() => runInsights(true),  150);
    if (nav === "report")   setTimeout(() => runReport(),        150);
  };

  // ── metric chips ────────────────────────────────────────────────────────────
  const toggleMetric = (m) => {
    setSelMetrics(prev => {
      if (prev.includes(m)) return prev.length === 1 ? prev : prev.filter(x => x !== m);
      const next = [...prev, m];
      setRows(r => r.map(row => ({ ...row, [m]: row[m] ?? 0 })));
      return next;
    });
  };

  const addCustom = () => {
    const v = customIn.trim();
    if (!v) return;
    if (!customList.includes(v)) setCustomList(p => [...p, v]);
    if (!selMetrics.includes(v)) {
      setSelMetrics(p => [...p, v]);
      setRows(r => r.map(row => ({ ...row, [v]: 0 })));
    }
    setCustomIn("");
  };

  const allChips = [...CATS[cat].metrics, ...customList];

  // ── table ───────────────────────────────────────────────────────────────────
  const addRow = () => {
    const r = { month: "New" };
    selMetrics.forEach(m => { r[m] = 0; });
    setRows(p => [...p, r]);
  };

  const rmRow = (i) => setRows(p => p.filter((_, idx) => idx !== i));

  const upd = (i, field, val) => {
    setRows(p => p.map((r, idx) => idx === i ? { ...r, [field]: field === "month" ? val : parseFloat(val) || 0 } : r));
  };

  // ── CSV upload ───────────────────────────────────────────────────────────────
  const loadCSV = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const lines = ev.target.result.trim().split("\n");
      const headers = lines[0].split(",").map(h => h.trim());
      const parsed = lines.slice(1).map(line => {
        const cells = line.split(",");
        const row = {};
        headers.forEach((h, i) => { row[h] = isNaN(cells[i]) ? cells[i]?.trim() : parseFloat(cells[i]) || 0; });
        return row;
      }).filter(r => r[headers[0]]);
      if (parsed.length) {
        setRows(parsed);
        const newMetrics = headers.filter(h => !["month","Month"].includes(h));
        if (newMetrics.length) setSelMetrics(newMetrics);
      }
    };
    reader.readAsText(f);
  };

  // ── bill upload ──────────────────────────────────────────────────────────────
  const handleBill = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setUpStatus("Reading your document...");
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64    = ev.target.result.split(",")[1];
      const mediaType = f.type;
      try {
        const res  = await fetch(`${API}/ai/extract-bill`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base64, mediaType }),
        });
        const json = await res.json();
        const ext  = json.extracted;
        if (ext?.metrics) {
          const newRow = { month: ext.month || f.name.split(".")[0] };
          Object.entries(ext.metrics).forEach(([k, v]) => {
            newRow[k] = v;
            if (!selMetrics.includes(k)) setSelMetrics(p => [...p, k]);
          });
          setRows(p => [...p, newRow]);
          const msg = json.demo
            ? `✅ Demo extraction added for "${newRow.month}" — add API key for real bill reading`
            : `✅ Extracted data from "${f.name}" and added a new row`;
          setUpStatus(msg);
        } else {
          setUpStatus("⚠️ Could not extract data. Try a clearer image or different file.");
        }
      } catch {
        setUpStatus("⚠️ Upload error. Make sure the backend is running.");
      }
    };
    reader.readAsDataURL(f);
  };

  // ── build dashboard ──────────────────────────────────────────────────────────
  const buildDashboard = async () => {
    try {
      await fetch(`${API}/data/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labels: rows.map(r => r.month), metrics: selMetrics, rows }),
      });
    } catch { /* backend may not be running, use local state */ }
    setTabDone(p => ({ ...p, t2: true }));
    goTab("t2");
  };

  // ── metric / chart controls ───────────────────────────────────────────────────
  const selMetric = async (m) => {
    setMetric(m);
    setLastSaved(new Date().toLocaleTimeString());
    try { await fetch(`${API}/config`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ metric: m, chartType }) }); } catch {}
  };

  const selChartType = async (ct) => {
    setChartType(ct);
    setLastSaved(new Date().toLocaleTimeString());
    try { await fetch(`${API}/config`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ metric, chartType: ct }) }); } catch {}
  };

  // ── chart data ────────────────────────────────────────────────────────────────
  const labels   = rows.map(r => r.month);
  const vals     = rows.map(r => r[metric] ?? 0);
  const color    = mColor(metric, selMetrics);

  const mainData = {
    labels,
    datasets: [{
      label: metric, data: vals,
      backgroundColor: chartType === "line" ? color + "33" : color + "cc",
      borderColor: color, borderWidth: 2, tension: 0.35, fill: true,
      pointBackgroundColor: color, pointRadius: 4, pointHoverRadius: 6,
    }],
  };

  const cmpData = {
    labels,
    datasets: selMetrics.map((m, i) => ({
      label: m, data: rows.map(r => r[m] ?? 0),
      borderColor: PALETTE[i % PALETTE.length],
      backgroundColor: PALETTE[i % PALETTE.length] + "22",
      tension: 0.35, fill: true, borderWidth: 2, pointRadius: 3,
    })),
  };

  const chartOpts = { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } } };
  const cmpOpts   = { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:"bottom", labels:{ boxWidth:8, font:{ size:10 } } } } };

  // ── KPI status logic ──────────────────────────────────────────────────────────
  const kpiStatus = (m) => {
    const v = rows.map(r => r[m] ?? 0);
    const latest = v[v.length - 1], prev = v[v.length - 2] ?? latest;
    const higherBetter = m.toLowerCase().includes("score") || m.toLowerCase().includes("compliance") || m.toLowerCase().includes("diversity") || m.toLowerCase().includes("renewable") || m.toLowerCase().includes("training");
    return higherBetter ? latest >= prev : latest <= prev;
  };

  // ── data text for AI ──────────────────────────────────────────────────────────
  const dataText = selMetrics.map(m => `${m}: ` + rows.map(r => `${r.month}=${r[m] ?? 0}`).join(", ")).join("\n");

  // ── AI: insights / predictions ────────────────────────────────────────────────
  const runInsights = async (predict) => {
    setInsightLoad(true);
    setInsightOut(null);
    goTab("t3");
    try {
      const res  = await fetch(`${API}/ai/insights`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataText, mode: predict ? "predict" : "narrative" }),
      });
      const json = await res.json();
      setInsightOut({ text: json.text, predict, demo: json.demo });
    } catch {
      setInsightOut({ text: "Could not reach backend. Make sure npm run dev is running in the backend folder.", predict, error: true });
    }
    setInsightLoad(false);
  };

  // ── AI: report ────────────────────────────────────────────────────────────────
  const runReport = async () => {
    setReportLoad(true);
    setReportOut(null);
    goTab("t4");
    try {
      const res  = await fetch(`${API}/ai/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataText }),
      });
      const json = await res.json();
      setReportOut({ text: json.text, demo: json.demo });
    } catch {
      setReportOut({ text: "Could not reach backend. Make sure npm run dev is running.", error: true });
    }
    setReportLoad(false);
  };

  const printReport = () => {
    const el = document.getElementById("reportContent");
    if (!el) return;
    const w = window.open("", "_blank");
    w.document.write(`<html><head><title>ESG Report</title><style>body{font-family:Georgia,serif;max-width:800px;margin:40px auto;padding:0 24px;line-height:1.8;color:#111}h3{margin-top:20px;border-bottom:1px solid #eee;padding-bottom:4px}p{margin-bottom:10px}</style></head><body>${el.innerHTML}</body></html>`);
    w.document.close(); w.print();
  };

  const formatReport = (text) => {
    if (!text) return null;
    return text.split("\n").filter(Boolean).map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**"))
        return <div key={i} style={S.repSec}>{line.replace(/\*\*/g, "")}</div>;
      if (line.startsWith("**"))
        return <div key={i} style={S.repSec}>{line.replace(/\*\*/g, "")}</div>;
      return <p key={i} style={S.repPara}>{line}</p>;
    });
  };

  const navItems = [
    { key:"input",     label:"Data Input" },
    { key:"dashboard", label:"Dashboard" },
    { key:"insights",  label:"Narrative Insights" },
    { key:"predict",   label:"Predictive Flags" },
    { key:"report",    label:"Report Generator" },
  ];

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div style={S.shell}>

      {/* ── SIDEBAR ── */}
      <aside style={S.sidebar}>
        <div style={S.brand}>
          <div style={S.brandName}>CODELESS ESG</div>
          <div style={S.brandSub}>AI-Powered Dashboard</div>
        </div>

        <div style={S.navSec}>Main</div>
        {navItems.slice(0,2).map(n => (
          <div key={n.key} style={S.nav(activeNav===n.key)} onClick={() => goNav(n.key)}>
            <span style={S.navDot(activeNav===n.key)} />
            {n.label}
          </div>
        ))}

        <div style={S.navSec}>AI Features</div>
        {navItems.slice(2).map(n => (
          <div key={n.key} style={S.nav(activeNav===n.key)} onClick={() => goNav(n.key)}>
            <span style={S.navDot(activeNav===n.key)} />
            {n.label}
          </div>
        ))}

        <div style={S.foot}>
          FYP II — Codeless Configuration<br />ESG Dashboard<br />Maryam Khadeejah Zamri
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={S.main}>
        <div style={S.topBar}>
          <div>
            <div style={S.title}>ESG Performance Dashboard</div>
            <div style={S.subtitle}>Upload bills or enter data manually — AI reads, analyses, predicts, and reports. No coding required.</div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <span style={S.badge()}>MVP</span>
            <span style={S.badge("#4a3aa7","#fff")}>✦ AI-Powered</span>
          </div>
        </div>

        {/* TABS */}
        <div style={S.tabs}>
          {[["t1","1","Input Data"],["t2","2","Dashboard"],["t3","3","AI Insights"],["t4","4","Report"]].map(([id,num,label]) => (
            <button key={id} style={S.tab(activeTab===id)} onClick={() => goTab(id)}>
              <span style={S.tabNum(activeTab===id, tabDone[id])}>{num}</span>
              {label}
            </button>
          ))}
        </div>

        {/* ══ TAB 1: INPUT ══ */}
        {activeTab === "t1" && (
          <>
            {/* Upload zone */}
            <div style={S.panel}>
              <div style={S.pLabel}>📄 Upload Bills or Documents (AI Auto-Read)</div>
              <div style={S.pHint}>Upload an electricity bill, water bill, or any utility invoice. AI extracts the numbers automatically.</div>
              <div style={{ ...S.uploadZone }} onClick={() => document.getElementById("billFile").click()}
                onMouseOver={e=>e.currentTarget.style.borderColor="#d98e2b"}
                onMouseOut={e=>e.currentTarget.style.borderColor="#c5cfe8"}>
                <div style={S.upIcon}>📂</div>
                <p style={{ fontSize:12.5, color:"#5c6786", margin:0 }}>
                  <strong style={{ color:"#0a1f44" }}>Click to upload</strong> — electricity bill, water bill, fuel invoice (JPG, PNG, PDF)
                </p>
                <input id="billFile" type="file" accept="image/*,.pdf" style={{ display:"none" }} onChange={handleBill} />
              </div>
              {upStatus && <div style={{ fontSize:12, color:"#5c6786", marginTop:6 }}>{upStatus}</div>}
            </div>

            {/* Category + metric selection */}
            <div style={S.panel}>
              <div style={S.pLabel}>ESG Category and Metric Selection</div>
              <div style={S.pHint}>Choose a pillar, then toggle the metrics you want to track. Add your own custom metrics below.</div>

              <div style={S.catGrid}>
                {Object.entries(CATS).map(([key, cat_]) => (
                  <div key={key} style={S.cat(cat===key)} onClick={() => setCat(key)}>
                    <div style={{ fontSize:11.5, fontWeight:700, color: cat_.color, marginBottom:2 }}>
                      {key==="E"?"🌿":""}{ key==="S"?"👥":""}{ key==="G"?"🏛️":""} {cat_.label}
                    </div>
                    <div style={{ fontSize:10.5, color:"#5c6786" }}>
                      {key==="E"?"Energy, water, carbon, waste":key==="S"?"Safety, training, diversity":"Compliance, risk, audits"}
                    </div>
                  </div>
                ))}
              </div>

              <div style={S.chips}>
                {allChips.map(m => (
                  <div key={m} style={S.chip(selMetrics.includes(m))} onClick={() => toggleMetric(m)}>{m}</div>
                ))}
                <div style={{ ...S.chip(false), borderStyle:"dashed", color:"#d98e2b" }} onClick={() => document.getElementById("customIn").focus()}>
                  + Custom
                </div>
              </div>

              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                <input
                  id="customIn"
                  value={customIn}
                  onChange={e => setCustomIn(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addCustom()}
                  placeholder="Add custom metric (e.g. Halal Certification Score)"
                  style={{ flex:1, maxWidth:360, border:"1.5px dashed #d98e2b", borderRadius:7, padding:"6px 12px", fontSize:12, fontFamily:"Inter,sans-serif", color:"#0a1f44", background:"#fffaf0", outline:"none" }}
                />
                <button style={S.btn("ghost")} onClick={addCustom}>+ Add</button>
              </div>
            </div>

            {/* Manual data table */}
            <div style={S.panel}>
              <div style={S.pLabel}>Manual Data Entry</div>
              <div style={S.pHint}>Type your monthly ESG figures below — just like a spreadsheet. Add or remove rows as needed.</div>
              <div style={S.tblWrap}>
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>Month</th>
                      {selMetrics.map(m => <th key={m} style={S.th}>{m}</th>)}
                      <th style={S.th}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i} style={{ background: i%2===0 ? "#fafbfd" : "#fff" }}>
                        <td style={S.td}><input style={{ ...S.tdInput, fontWeight:600, color:"#0a1f44" }} value={row.month} onChange={e => upd(i,"month",e.target.value)} /></td>
                        {selMetrics.map(m => (
                          <td key={m} style={S.td}><input type="number" style={S.tdInput} value={row[m]??0} onChange={e => upd(i,m,e.target.value)} /></td>
                        ))}
                        <td style={S.td}>
                          <button onClick={() => rmRow(i)} style={{ border:"none", background:"none", cursor:"pointer", color:"#d3473f", fontSize:14, padding:"4px 8px" }}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={S.rowActs}>
                <button style={S.btn("ghost")} onClick={addRow}>+ Add Month</button>
                <button style={S.btn("gold")} onClick={buildDashboard}>Build Dashboard →</button>
                <label style={{ fontSize:12, color:"#5c6786", cursor:"pointer", display:"flex", alignItems:"center", gap:5 }}>
                  📎 CSV upload
                  <input type="file" accept=".csv" style={{ display:"none" }} onChange={loadCSV} />
                </label>
              </div>
            </div>
          </>
        )}

        {/* ══ TAB 2: DASHBOARD ══ */}
        {activeTab === "t2" && (
          <>
            {/* KPI cards */}
            <div style={S.kpiGrid}>
              {selMetrics.map(m => {
                const v = rows.map(r => r[m]??0);
                const latest = v[v.length-1];
                const good = kpiStatus(m);
                const c = mColor(m, selMetrics);
                return (
                  <div key={m} style={S.kpi(metric===m)} onClick={() => selMetric(m)}>
                    <div style={{ position:"absolute", top:0, left:0, width:4, height:"100%", background:c, borderRadius:"12px 0 0 12px" }} />
                    <div style={S.kpiPill(good)}>{good ? "On Target" : "Watch"}</div>
                    <div style={S.kpiName}>{m}</div>
                    <div style={S.kpiNum}>{Math.round(latest*100)/100}</div>
                    <div style={S.kpiUnit}>{rows.length} month{rows.length!==1?"s":""} of data</div>
                  </div>
                );
              })}
            </div>

            {/* Charts + Console */}
            <div style={S.cGrid}>
              <div>
                <div style={S.panel}>
                  <div style={S.pLabel}>Trend Chart — {metric}</div>

                  {/* Metric segmented control */}
                  <div style={S.seg}>
                    {selMetrics.map(m => (
                      <button key={m} style={S.segBtn(metric===m)} onClick={() => selMetric(m)}>
                        {m.split(" ")[0]}
                      </button>
                    ))}
                  </div>

                  {/* Chart type segmented control */}
                  <div style={S.seg}>
                    {["bar","line"].map(t => (
                      <button key={t} style={S.segBtn(chartType===t)} onClick={() => selChartType(t)}>
                        {t.charAt(0).toUpperCase()+t.slice(1)}
                      </button>
                    ))}
                  </div>

                  <div style={{ position:"relative", height:190 }}>
                    {chartType === "bar"
                      ? <Bar   data={mainData} options={chartOpts} />
                      : <Line  data={mainData} options={chartOpts} />}
                  </div>
                </div>

                <div style={S.panel}>
                  <div style={S.pLabel}>All Metrics Comparison</div>
                  <div style={{ position:"relative", height:170 }}>
                    <Line data={cmpData} options={cmpOpts} />
                  </div>
                </div>
              </div>

              <div>
                {/* Live Config Console */}
                <div style={S.console}>
                  <div style={S.cTitle}>Live Configuration Console</div>
                  <div><span style={S.cKey}>metric</span>: <span style={S.cVal}>"{metric}"</span></div>
                  <div><span style={S.cKey}>chartType</span>: <span style={S.cVal}>"{chartType}"</span></div>
                  <div><span style={S.cKey}>dataSource</span>: <span style={S.cVal}>"user input"</span></div>
                  <div><span style={S.cKey}>codingRequired</span>: <span style={S.cVal}>false</span></div>
                  <div style={S.cTs}>saved {lastSaved}</div>
                </div>

                {/* AI action buttons */}
                <div style={S.panel}>
                  <div style={{ ...S.pLabel, marginBottom:12 }}>AI Actions</div>
                  <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                    <button style={S.btn("ai")} onClick={() => { goTab("t3"); setTimeout(() => runInsights(false), 100); }}>
                      ✦ Generate Narrative Insights
                    </button>
                    <button style={S.btn("ai")} onClick={() => { goTab("t3"); setTimeout(() => runInsights(true), 100); }}>
                      📈 Run Predictive Analysis
                    </button>
                    <button style={S.btn("green")} onClick={() => { goTab("t4"); setTimeout(runReport, 100); }}>
                      📄 Generate Board Report
                    </button>
                  </div>
                </div>

                <div style={S.panel}>
                  <button style={{ ...S.btn("ghost"), width:"100%", fontSize:11.5 }} onClick={() => goTab("t1")}>← Edit Data</button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ══ TAB 3: AI INSIGHTS ══ */}
        {activeTab === "t3" && (
          <div style={S.panel}>
            <div style={S.pLabel}>✦ AI Narrative Insights and Predictive Analysis</div>
            <div style={S.pHint}>AI reads your ESG data and writes a plain-English analysis. Choose past analysis or future predictions.</div>
            <div style={{ display:"flex", gap:8, marginBottom:14, flexWrap:"wrap" }}>
              <button style={S.btn("ai")} onClick={() => runInsights(false)}>✦ Analyse Past Performance</button>
              <button style={S.btn("ai")} onClick={() => runInsights(true)}>📈 Predict Future Trends</button>
            </div>

            {insightLoad && (
              <div style={S.iBox("past")}>
                <div style={S.iHead}><Dots /> Generating analysis...</div>
              </div>
            )}

            {insightOut && !insightLoad && (
              <div style={S.iBox(insightOut.predict ? "future" : "past")}>
                {insightOut.demo && (
                  <div style={{ fontSize:11, background:"#fffdf0", border:"0.5px solid #f4c570", borderRadius:6, padding:"6px 10px", marginBottom:10, color:"#854f0b" }}>
                    Demo mode — add CLAUDE_API_KEY to backend/.env for live AI analysis
                  </div>
                )}
                <div style={S.iHead}>
                  {insightOut.predict ? "📈 Predictive Flags — What's Coming" : "✦ Narrative Insights — What Happened"}
                </div>
                <div style={S.iBody}>
                  {insightOut.text.split("\n").filter(Boolean).map((p_, i) => <p key={i} style={{ marginBottom:8 }}>{p_}</p>)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ TAB 4: REPORT ══ */}
        {activeTab === "t4" && (
          <div style={S.panel}>
            <div style={S.pLabel}>📄 One-Click Board Report Generator</div>
            <div style={S.pHint}>AI writes a complete, formal ESG report ready to send to the C-suite. Click Generate, then Print to save as PDF.</div>
            <div style={{ display:"flex", gap:8, marginBottom:14, flexWrap:"wrap" }}>
              <button style={S.btn("green")} onClick={runReport}>📄 Generate Full Report</button>
              <button style={S.btn("ghost")} onClick={printReport}>🖨️ Print / Save as PDF</button>
            </div>

            {reportLoad && (
              <div style={S.iBox("rep")}>
                <div style={S.iHead}><Dots /> Writing your board report...</div>
              </div>
            )}

            {reportOut && !reportLoad && (
              <div style={S.iBox("rep")}>
                {reportOut.demo && (
                  <div style={{ fontSize:11, background:"#fffdf0", border:"0.5px solid #f4c570", borderRadius:6, padding:"6px 10px", marginBottom:12, color:"#854f0b" }}>
                    Demo mode — add CLAUDE_API_KEY to backend/.env for live AI report generation
                  </div>
                )}
                <div id="reportContent">
                  <div style={S.repHead}>ESG Performance Report</div>
                  <div style={S.repMeta}>
                    Generated: {new Date().toLocaleDateString("en-MY",{year:"numeric",month:"long",day:"numeric"})} · Codeless ESG Dashboard · Maryam Khadeejah Zamri
                  </div>
                  {formatReport(reportOut.text)}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
