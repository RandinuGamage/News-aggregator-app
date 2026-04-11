import { useEffect, useState, useRef } from "react";
import Chart from "./Charts";

const API = "http://localhost:3000";

const tabs = ["All", "Sports", "Health", "Politics", "Economy", "SriLanka", "Technology"];

const TAB_META = {
  All:        { icon: "🗞️", label: "For you" },
  Sports:     { icon: "⚽", label: "Sports" },
  Health:     { icon: "🏥", label: "Health" },
  Politics:   { icon: "🏛️", label: "Politics" },
  Economy:    { icon: "📈", label: "Economy" },
  SriLanka:   { icon: "🇱🇰", label: "Sri Lanka" },
  Technology: { icon: "💻", label: "Technology" },
};

const CAT_COLORS = {
  Politics:   { light: "#fce8e6", dark: "#5c1010", text: "#c5221f",  darkText: "#f28b82",  bar: "#f28b82" },
  Economy:    { light: "#e6f4ea", dark: "#0d3318", text: "#137333",  darkText: "#81c995",  bar: "#81c995" },
  SriLanka:   { light: "#e8f0fe", dark: "#0d2a5e", text: "#1a73e8",  darkText: "#8ab4f8",  bar: "#8ab4f8" },
  Technology: { light: "#f3e8fd", dark: "#2d1059", text: "#7b1fa2",  darkText: "#cf93f9",  bar: "#cf93f9" },
  Sports:     { light: "#fff3e0", dark: "#3d2000", text: "#e65100",  darkText: "#ffb74d",  bar: "#ffb74d" },
  Health:     { light: "#e0f7fa", dark: "#003d45", text: "#00796b",  darkText: "#4db6ac",  bar: "#4db6ac" },
  default:    { light: "#f1f3f4", dark: "#303134", text: "#5f6368",  darkText: "#9aa0a6",  bar: "#9aa0a6" },
};

const SENTIMENT_META = {
  positive: { icon: "▲", color: "#137333", darkColor: "#81c995", label: "Positive", bar: "#34a853" },
  negative: { icon: "▼", color: "#c5221f", darkColor: "#f28b82", label: "Negative", bar: "#ea4335" },
  neutral:  { icon: "●", color: "#80868b", darkColor: "#9aa0a6", label: "Neutral",  bar: "#9aa0a6" },
};

const BAR_PALETTE = ["#4285f4","#34a853","#fbbc04","#ea4335","#a142f4","#00bcd4","#ff6d00","#0f9d58"];

function normalizeCategory(cat) {
  if (!cat) return "Other";
  const map = { srilanka:"SriLanka", sports:"Sports", politics:"Politics", economy:"Economy", technology:"Technology", health:"Health" };
  return map[cat.toLowerCase()] || cat;
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function useDark() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("theme") === "dark"; } catch { return false; }
  });
  const toggle = () => setDark(d => {
    const next = !d;
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
    return next;
  });
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, []);
  return [dark, toggle];
}

// ════════════════════════════════════════
// APP
// ════════════════════════════════════════
export default function App() {
  const [articles, setArticles]   = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [keyword, setKeyword]     = useState("");
  const [loading, setLoading]     = useState(false);
  const [liveIndicator, setLiveIndicator] = useState(false);
  const [dark, toggleDark]        = useDark();
  const [searchFocused, setSearchFocused] = useState(false);

  // Analytics state — one per endpoint
  const [catData,       setCatData]       = useState([]);
  const [trendData,     setTrendData]     = useState([]);
  const [sourcesData,   setSourcesData]   = useState([]);
  const [sentimentData, setSentimentData] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const inputRef = useRef(null);

  const bg      = dark ? "#1f1f1f" : "#f8f9fa";
  const surface = dark ? "#2d2d2d" : "#ffffff";
  const border  = dark ? "#3c3c3c" : "#e0e0e0";
  const text1   = dark ? "#e8eaed" : "#202124";
  const text2   = dark ? "#9aa0a6" : "#5f6368";
  const text3   = dark ? "#6c757d" : "#80868b";
  const blue    = "#1a73e8";
  const hdrBg   = dark ? "rgba(31,31,31,0.88)" : "rgba(255,255,255,0.90)";

  // ── Fetch news
  const fetchNews = async (tab = activeTab, kw = keyword) => {
    setLoading(true);
    let url = `${API}/news`;
    const params = [];
    if (tab !== "All") params.push(`category=${tab}`);
    if (kw) params.push(`keyword=${kw}`);
    if (params.length) url += "?" + params.join("&");
    try {
      const res = await fetch(url);
      const data = await res.json();
      setArticles(data.map(a => ({ ...a, category: normalizeCategory(a.category) })));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  // ── Fetch all 4 analytics endpoints in parallel
  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const [catRes, trendRes, srcRes, sentRes] = await Promise.all([
        fetch(`${API}/analytics/categories?days=1`),
        fetch(`${API}/analytics/trend?days=7`),
        fetch(`${API}/analytics/sources?days=1`),
        fetch(`${API}/analytics/sentiment?days=1`),
      ]);
      const [cat, trend, src, sent] = await Promise.all([
        catRes.json(), trendRes.json(), srcRes.json(), sentRes.json()
      ]);
      setCatData(Array.isArray(cat)   ? cat   : []);
      setTrendData(Array.isArray(trend) ? trend : []);
      setSourcesData(Array.isArray(src)   ? src   : []);
      setSentimentData(Array.isArray(sent)  ? sent  : []);
    } catch (e) { console.error("Analytics error:", e); }
    setAnalyticsLoading(false);
  };

  // ── Initial load
  useEffect(() => { fetchNews(); fetchAnalytics(); }, []);

  // ── Auto-refresh every 60s
  useEffect(() => {
    const iv = setInterval(() => {
      setLiveIndicator(true);
      fetchNews(activeTab, keyword);
      fetchAnalytics();
      setTimeout(() => setLiveIndicator(false), 2000);
    }, 60000);
    return () => clearInterval(iv);
  }, [activeTab, keyword]);

  const hero      = articles[0];
  const cluster1  = articles.slice(1, 4);
  const featured2 = articles[4];
  const cluster2  = articles.slice(5, 8);
  const remainder = articles.slice(8);
  const shared    = { surface, border, text1, text2, text3, dark, blue };

  return (
    <div style={{ background: bg, minHeight: "100vh", fontFamily: "'Georgia',serif", transition: "background 0.2s" }}>

      {/* ═══ HEADER ═══ */}
      <header style={{
        position: "sticky", top: 0, zIndex: 200,
        background: hdrBg, backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
        borderBottom: `1px solid ${border}`,
        boxShadow: dark ? "0 1px 6px rgba(0,0,0,0.5)" : "0 1px 4px rgba(0,0,0,0.07)",
        transition: "background 0.2s",
      }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", flexWrap: "wrap" }}>

            {/* Logo */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <div style={{
                          width: 34,
                          height: 34,
                          borderRadius: 8,
                          background: "linear-gradient(135deg,#dbeafe,#ede9fe)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 17,
                        }}
                      >
                        <img
                          src="/699beb30-2731-4b9b-8f96-e2aebdcab190 (1).png"
                          alt="NewsPulse logo"
                          style={{ width: "75%", height: "75%", objectFit: "cover" }}
                        />
                      </div>
                      <span style={{ fontFamily: "'Georgia',serif", fontSize: 20, fontWeight: 700, color: text1 }}>NewsPulse</span>
                      <span style={{ fontFamily: "sans-serif", fontSize: 10, color: text3, borderLeft: `1px solid ${border}`, paddingLeft: 8, letterSpacing: "0.06em", textTransform: "uppercase" }}>Sri Lanka</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: "sans-serif", fontSize: 10, fontWeight: 700, color: "#c5221f", background: dark ? "#4a1c1a" : "#fce8e6", padding: "2px 7px", borderRadius: 10, marginLeft: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#c5221f", display: "inline-block", animation: liveIndicator ? "np-pulse 0.4s ease-in-out 4" : "np-livepulse 2s ease-in-out infinite" }} />
                      LIVE
                      </span>
                      </div>

            {/* Search */}
            <div style={{
              flex: 1, minWidth: 160, maxWidth: 520,
              display: "flex", alignItems: "center", gap: 8,
              background: searchFocused ? surface : (dark ? "#3a3a3a" : "#f1f3f4"),
              border: `1.5px solid ${searchFocused ? blue : "transparent"}`,
              borderRadius: 24, padding: "7px 14px",
              boxShadow: searchFocused ? `0 0 0 3px ${dark ? "rgba(26,115,232,0.28)" : "rgba(26,115,232,0.12)"}` : "none",
              transition: "all 0.2s",
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={text3} strokeWidth="2.2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input ref={inputRef} value={keyword}
                onChange={e => setKeyword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && fetchNews(activeTab, keyword)}
                onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}
                placeholder="Search topics, sources…"
                style={{ border: "none", background: "transparent", outline: "none", fontFamily: "sans-serif", fontSize: 14, color: text1, width: "100%" }}
              />
              {keyword && (
                <button onClick={() => { setKeyword(""); fetchNews(activeTab, ""); }}
                  style={{ border: "none", background: "none", cursor: "pointer", color: text3, fontSize: 18, padding: 0, lineHeight: 1 }}>×</button>
              )}
            </div>

            <div style={{ flex: 1 }} />
            <button onClick={() => fetchNews(activeTab, keyword)} style={{ background: blue, color: "#fff", border: "none", borderRadius: 20, padding: "8px 18px", fontFamily: "sans-serif", fontWeight: 600, fontSize: 13, cursor: "pointer", flexShrink: 0 }}>Search</button>
            <button onClick={toggleDark} style={{ border: `1px solid ${border}`, borderRadius: "50%", width: 36, height: 36, background: surface, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background 0.2s" }}>{dark ? "☀️" : "🌙"}</button>
          </div>

          {/* Tabs */}
          <nav style={{ display: "flex", overflowX: "auto", scrollbarWidth: "none", borderTop: `1px solid ${border}`, gap: 2 }}>
            {tabs.map(tab => {
              const active = activeTab === tab;
              return (
                <button key={tab} onClick={() => { setActiveTab(tab); fetchNews(tab, keyword); }} style={{
                  border: "none", background: "none", cursor: "pointer", padding: "11px 14px",
                  fontFamily: "sans-serif", fontSize: 14, fontWeight: active ? 700 : 400,
                  color: active ? blue : text2, borderBottom: `2.5px solid ${active ? blue : "transparent"}`,
                  whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 5,
                  transition: "color 0.15s", marginBottom: -1,
                }}>
                  <span>{TAB_META[tab].icon}</span><span>{TAB_META[tab].label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ═══ MAIN ═══ */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>

        {/* ── Analytics Dashboard (All tab only) ── */}
        {activeTab === "All" && (
          <section style={{ marginBottom: 32 }}>
            <SectionLabel text="📊 Live analytics — last 24 hours" text3={text3} border={border} />

            {analyticsLoading && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 14 }}>
                {[...Array(4)].map((_, i) => <SkeletonCard key={i} surface={surface} dark={dark} height={180} />)}
              </div>
            )}

            {!analyticsLoading && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 14 }}>

                {/* 1. Category distribution */}
                <AnalyticsCard title="By Category" icon="🗂️" surface={surface} border={border} text1={text1} text3={text3} dark={dark}>
                  <HorizBarChart
                    data={catData}
                    getColor={d => { const c = CAT_COLORS[normalizeCategory(d.name)]; return dark ? c?.bar || "#9aa0a6" : c?.text || "#5f6368"; }}
                    dark={dark} text3={text3}
                  />
                </AnalyticsCard>

                {/* 2. Trend over 7 days */}
                <AnalyticsCard title="Articles / Day (7d)" icon="📈" surface={surface} border={border} text1={text1} text3={text3} dark={dark}>
                  <SparkLineChart data={trendData} dark={dark} text3={text3} blue={blue} />
                </AnalyticsCard>

                {/* 3. Top sources */}
                <AnalyticsCard title="Top Sources" icon="🏆" surface={surface} border={border} text1={text1} text3={text3} dark={dark}>
                  <HorizBarChart
                    data={sourcesData}
                    getColor={(_, i) => BAR_PALETTE[i % BAR_PALETTE.length]}
                    dark={dark} text3={text3}
                  />
                </AnalyticsCard>

                {/* 4. Sentiment breakdown */}
                <AnalyticsCard title="Sentiment" icon="❤️" surface={surface} border={border} text1={text1} text3={text3} dark={dark}>
                  <SentimentDonut data={sentimentData} dark={dark} text1={text1} text3={text3} />
                </AnalyticsCard>

              </div>
            )}
          </section>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 16 }}>
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} surface={surface} dark={dark} />)}
          </div>
        )}

        {/* Empty state */}
        {!loading && articles.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 0", fontFamily: "sans-serif" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: text1, marginBottom: 6 }}>No results found</div>
            <div style={{ color: text3, fontSize: 14 }}>Try different keywords or pick another category</div>
          </div>
        )}

        {/* Articles */}
        {!loading && articles.length > 0 && (
          <>
            <StoryBlock
              headline={activeTab === "All" ? "Top stories" : TAB_META[activeTab]?.label}
              hero={hero} cluster={cluster1} {...shared}
            />
            {featured2 && <StoryBlock headline="More stories" hero={featured2} cluster={cluster2} {...shared} />}
            {remainder.length > 0 && (
              <>
                <SectionLabel text="Latest" text3={text3} border={border} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 14 }}>
                  {remainder.map((a, i) => <SmallCard key={i} article={a} {...shared} />)}
                </div>
              </>
            )}
          </>
        )}
      </main>

      <footer style={{ borderTop: `1px solid ${border}`, textAlign: "center", padding: "24px 16px", fontFamily: "sans-serif", fontSize: 12, color: text3, marginTop: 48 }}>
        © {new Date().getFullYear()} NewsPulse · Sri Lanka · Auto-refreshes every 60s
      </footer>

      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { display: none; }
        @keyframes np-pulse     { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes np-livepulse { 0%,100%{opacity:1} 50%{opacity:.3} }
      `}</style>
    </div>
  );
}

// ════════════════════════════════════════
// ANALYTICS CARD WRAPPER
// ════════════════════════════════════════
function AnalyticsCard({ title, icon, surface, border, text1, text3, dark, children }) {
  return (
    <div style={{ background: surface, borderRadius: 12, border: `1px solid ${border}`, padding: "18px 20px", transition: "background 0.2s" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
        <span style={{ fontSize: 15 }}>{icon}</span>
        <span style={{ fontFamily: "sans-serif", fontSize: 12, fontWeight: 700, color: text3, letterSpacing: "0.07em", textTransform: "uppercase" }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

// ── Horizontal bar chart (categories / sources)
function HorizBarChart({ data, getColor, dark, text3 }) {
  if (!data || data.length === 0) return <EmptyChart text3={text3} />;
  const max = Math.max(...data.map(d => d.value || 0), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {data.map((d, i) => {
        const pct = ((d.value / max) * 100).toFixed(1);
        const color = getColor(d, i);
        return (
          <div key={i}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "sans-serif", fontSize: 12, color: dark ? "#c8cdd4" : "#3c4043", marginBottom: 4 }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "70%" }}>{d.name || "Unknown"}</span>
              <span style={{ fontWeight: 700, color, flexShrink: 0 }}>{d.value}</span>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: dark ? "#3c3c3c" : "#f1f3f4", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.6s ease" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Sparkline / area chart for trend
function SparkLineChart({ data, dark, text3, blue }) {
  if (!data || data.length === 0) return <EmptyChart text3={text3} />;
  const W = 220, H = 80, PAD = 8;
  const counts = data.map(d => d.count || 0);
  const maxV = Math.max(...counts, 1);
  const pts = data.map((d, i) => {
    const x = PAD + (i / Math.max(data.length - 1, 1)) * (W - PAD * 2);
    const y = PAD + (1 - d.count / maxV) * (H - PAD * 2);
    return [x, y];
  });
  const polyline = pts.map(p => p.join(",")).join(" ");
  const area = `M${pts[0][0]},${pts[0][1]} ` + pts.slice(1).map(p => `L${p[0]},${p[1]}`).join(" ") + ` L${pts[pts.length-1][0]},${H-PAD} L${pts[0][0]},${H-PAD} Z`;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={blue} stopOpacity="0.3" />
            <stop offset="100%" stopColor={blue} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#spark-grad)" />
        <polyline points={polyline} fill="none" stroke={blue} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill={blue} />
        ))}
      </svg>
      {/* x-axis labels */}
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "sans-serif", fontSize: 10, color: text3, marginTop: 4 }}>
        {data.length > 0 && <span>{data[0]?.date?.slice(5)}</span>}
        {data.length > 1 && <span>{data[data.length - 1]?.date?.slice(5)}</span>}
      </div>
    </div>
  );
}

// ── Donut chart for sentiment
function SentimentDonut({ data, dark, text1, text3 }) {
  if (!data || data.length === 0) return <EmptyChart text3={text3} />;

  const total = data.reduce((s, d) => s + (d.value || 0), 0) || 1;
  const CX = 60, CY = 60, R = 48, STROKE = 14;
  const circumference = 2 * Math.PI * R;

  let offset = 0;
  const segments = data.map(d => {
    const key = (d.name || "neutral").toLowerCase();
    const meta = SENTIMENT_META[key] || SENTIMENT_META.neutral;
    const pct = d.value / total;
    const seg = { pct, offset, color: meta.bar, label: meta.label, value: d.value };
    offset += pct;
    return seg;
  });

  // Find dominant sentiment
  const dominant = [...data].sort((a, b) => b.value - a.value)[0];
  const domKey   = (dominant?.name || "neutral").toLowerCase();
  const domMeta  = SENTIMENT_META[domKey] || SENTIMENT_META.neutral;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      {/* Donut */}
      <svg width={CX * 2} height={CY * 2} viewBox={`0 0 ${CX * 2} ${CY * 2}`} style={{ flexShrink: 0 }}>
        {segments.map((seg, i) => (
          <circle key={i}
            cx={CX} cy={CY} r={R}
            fill="none"
            stroke={seg.color}
            strokeWidth={STROKE}
            strokeDasharray={`${seg.pct * circumference} ${circumference}`}
            strokeDashoffset={-seg.offset * circumference}
            transform={`rotate(-90 ${CX} ${CY})`}
            strokeLinecap="butt"
          />
        ))}
        {/* center label */}
        <text x={CX} y={CY - 6} textAnchor="middle" fontFamily="sans-serif" fontSize="11" fontWeight="700" fill={dark ? domMeta.darkColor || domMeta.bar : domMeta.bar}>
          {domMeta.icon}
        </text>
        <text x={CX} y={CY + 8} textAnchor="middle" fontFamily="sans-serif" fontSize="9" fill={dark ? "#9aa0a6" : "#5f6368"}>
          {domMeta.label}
        </text>
      </svg>

      {/* Legend */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {segments.map((seg, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "sans-serif" }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: seg.color, flexShrink: 0, display: "inline-block" }} />
            <span style={{ fontSize: 12, color: dark ? "#c8cdd4" : "#3c4043" }}>{seg.label}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: seg.color, marginLeft: "auto" }}>{seg.value}</span>
          </div>
        ))}
        <div style={{ fontFamily: "sans-serif", fontSize: 11, color: text3, marginTop: 2 }}>
          Total: <b style={{ color: dark ? "#e8eaed" : "#202124" }}>{total}</b>
        </div>
      </div>
    </div>
  );
}

function EmptyChart({ text3 }) {
  return <div style={{ fontFamily: "sans-serif", fontSize: 13, color: text3, textAlign: "center", padding: "20px 0" }}>No data yet</div>;
}

// ════════════════════════════════════════
// STORY BLOCK
// ════════════════════════════════════════
function StoryBlock({ headline, hero, cluster, surface, border, text1, text2, text3, dark, blue }) {
  if (!hero) return null;
  return (
    <section style={{ marginBottom: 32 }}>
      <SectionLabel text={headline} text3={text3} border={border} />
      <div className="story-block" style={{
        display: "grid", gridTemplateColumns: "minmax(0,1.7fr) minmax(0,1fr)",
        background: surface, borderRadius: 14, border: `1px solid ${border}`,
        overflow: "hidden", transition: "background 0.2s",
      }}>
        <HeroCard article={hero} text1={text1} text3={text3} dark={dark} blue={blue} border={border} />
        <div style={{ borderLeft: `1px solid ${border}`, display: "flex", flexDirection: "column" }}>
          {cluster.map((a, i) => (
            <ClusterRow key={i} article={a} last={i === cluster.length - 1} text1={text1} text3={text3} dark={dark} border={border} />
          ))}
        </div>
      </div>
      <style>{`
        @media(max-width:660px){
          .story-block{display:block!important;}
          .story-block>div:last-child{border-left:none!important;border-top:1px solid ${border};}
        }
      `}</style>
    </section>
  );
}

// ════════════════════════════════════════
// HERO CARD
// ════════════════════════════════════════
function HeroCard({ article, text1, text3, dark, blue, border }) {
  const [hov, setHov]       = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const cat  = CAT_COLORS[article.category] || CAT_COLORS.default;
  const sent = SENTIMENT_META[article.sentiment?.toLowerCase()] || SENTIMENT_META.neutral;

  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: "flex", flexDirection: "column", background: hov ? (dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.014)") : "transparent", transition: "background 0.15s" }}
    >
      {article.image && !imgErr && (
        <div style={{ width: "100%", height: 200, overflow: "hidden", flexShrink: 0 }}>
          <img src={article.image} alt={article.title} onError={() => setImgErr(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 0.4s", transform: hov ? "scale(1.03)" : "scale(1)" }} />
        </div>
      )}
      <div style={{ padding: "22px 26px 20px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <CatBadge category={article.category} dark={dark} cat={cat} />
            <SentimentPill sent={sent} dark={dark} />
          </div>
          <div style={{ marginTop: 12, fontFamily: "'Georgia',serif", fontSize: "clamp(16px,2vw,21px)", fontWeight: 700, color: text1, lineHeight: 1.4 }}>{article.title}</div>
          {article.summary && (
            <p style={{ marginTop: 10, fontFamily: "sans-serif", fontSize: 14, color: dark ? "#9aa0a6" : "#5f6368", lineHeight: 1.6, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", margin: "10px 0 0" }}>
              {article.summary}
            </p>
          )}
          <div style={{ marginTop: 10, fontFamily: "sans-serif", fontSize: 12, color: text3, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Dot color={text3} /> {article.source}</span>
            {article.published_at && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><ClockIcon color={text3} /> {timeAgo(article.published_at)}</span>}
          </div>
        </div>
        <a href={article.url} target="_blank" rel="noopener noreferrer"
          onMouseEnter={e => e.currentTarget.style.background = "#1557b0"}
          onMouseLeave={e => e.currentTarget.style.background = blue}
          style={{ marginTop: 18, display: "inline-flex", alignItems: "center", gap: 6, background: blue, color: "#fff", textDecoration: "none", borderRadius: 20, padding: "9px 18px", fontFamily: "sans-serif", fontSize: 13, fontWeight: 600, width: "fit-content", transition: "background 0.15s" }}>
          Read full story →
        </a>
      </div>
    </div>
  );
}

// ════════════════════════════════════════
// CLUSTER ROW
// ════════════════════════════════════════
function ClusterRow({ article, last, text1, text3, dark, border }) {
  const [hov, setHov]       = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const cat  = CAT_COLORS[article.category] || CAT_COLORS.default;
  const sent = SENTIMENT_META[article.sentiment?.toLowerCase()] || SENTIMENT_META.neutral;

  return (
    <a href={article.url} target="_blank" rel="noopener noreferrer"
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: "flex", gap: 12, textDecoration: "none", flex: 1, padding: "14px 16px", borderBottom: last ? "none" : `1px solid ${border}`, background: hov ? (dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)") : "transparent", transition: "background 0.15s", alignItems: "flex-start" }}
    >
      {article.image && !imgErr && (
        <div style={{ width: 72, height: 56, borderRadius: 8, overflow: "hidden", flexShrink: 0 }}>
          <img src={article.image} alt="" onError={() => setImgErr(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, flexWrap: "wrap" }}>
          <CatBadge category={article.category} dark={dark} cat={cat} small />
          <SentimentPill sent={sent} dark={dark} small />
        </div>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 14, fontWeight: 600, color: text1, lineHeight: 1.45, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{article.title}</div>
        <div style={{ fontFamily: "sans-serif", fontSize: 11, color: text3, marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Dot color={text3} size={4} />{article.source}</span>
          {article.published_at && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><ClockIcon color={text3} size={10} />{timeAgo(article.published_at)}</span>}
        </div>
      </div>
    </a>
  );
}

// ════════════════════════════════════════
// SMALL CARD
// ════════════════════════════════════════
function SmallCard({ article, surface, border, text1, text3, dark, blue }) {
  const [hov, setHov]       = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const cat  = CAT_COLORS[article.category] || CAT_COLORS.default;
  const sent = SENTIMENT_META[article.sentiment?.toLowerCase()] || SENTIMENT_META.neutral;

  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={{
      background: surface, borderRadius: 12, border: `1px solid ${border}`,
      display: "flex", flexDirection: "column", overflow: "hidden",
      boxShadow: hov ? (dark ? "0 4px 20px rgba(0,0,0,0.5)" : "0 4px 16px rgba(0,0,0,0.1)") : "none",
      transform: hov ? "translateY(-2px)" : "none",
      transition: "box-shadow 0.2s, transform 0.15s, background 0.2s",
    }}>
      {article.image && !imgErr && (
        <div style={{ width: "100%", height: 140, overflow: "hidden", flexShrink: 0 }}>
          <img src={article.image} alt="" onError={() => setImgErr(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 0.4s", transform: hov ? "scale(1.04)" : "scale(1)" }} />
        </div>
      )}
      <div style={{ padding: "14px 16px 0", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          <CatBadge category={article.category} dark={dark} cat={cat} small />
          <SentimentPill sent={sent} dark={dark} small />
        </div>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 15, fontWeight: 700, color: text1, lineHeight: 1.45, marginBottom: 6 }}>{article.title}</div>
        {article.summary && (
          <p style={{ fontFamily: "sans-serif", fontSize: 13, color: dark ? "#9aa0a6" : "#5f6368", lineHeight: 1.55, margin: "0 0 6px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {article.summary}
          </p>
        )}
        <div style={{ fontFamily: "sans-serif", fontSize: 11, color: text3, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Dot color={text3} size={4} />{article.source}</span>
          {article.published_at && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><ClockIcon color={text3} size={10} />{timeAgo(article.published_at)}</span>}
        </div>
      </div>
      <div style={{ padding: "12px 16px 14px", marginTop: "auto" }}>
        <a href={article.url} target="_blank" rel="noopener noreferrer" style={{ fontFamily: "sans-serif", fontSize: 13, fontWeight: 600, color: hov ? (dark ? "#8ab4f8" : "#1557b0") : blue, textDecoration: "none", display: "flex", alignItems: "center", gap: 4, transition: "color 0.15s" }}>
          Read more
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
          </svg>
        </a>
      </div>
    </div>
  );
}

// ════════════════════════════════════════
// HELPERS
// ════════════════════════════════════════
function CatBadge({ category, dark, cat, small }) {
  return (
    <span style={{ background: dark ? cat.dark : cat.light, color: dark ? cat.darkText : cat.text, fontFamily: "sans-serif", fontWeight: 700, letterSpacing: "0.03em", fontSize: small ? 10 : 11, padding: small ? "2px 8px" : "3px 10px", borderRadius: 20 }}>
      {category === "SriLanka" ? "Sri Lanka" : category}
    </span>
  );
}

function SentimentPill({ sent, dark, small }) {
  const color = dark ? sent.darkColor : sent.color;
  return (
    <span style={{ fontFamily: "sans-serif", fontSize: small ? 10 : 11, fontWeight: 600, color, display: "inline-flex", alignItems: "center", gap: 3, background: color + (dark ? "22" : "18"), padding: small ? "2px 7px" : "2px 8px", borderRadius: 20 }}>
      <span style={{ fontSize: small ? 8 : 9 }}>{sent.icon}</span>{sent.label}
    </span>
  );
}

function Dot({ color, size = 6 }) {
  return <span style={{ width: size, height: size, borderRadius: "50%", background: color, display: "inline-block", flexShrink: 0 }} />;
}

function ClockIcon({ color, size = 11 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  );
}

function SectionLabel({ text, text3, border }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 14px" }}>
      <span style={{ fontFamily: "sans-serif", fontSize: 11, fontWeight: 700, color: text3, letterSpacing: "0.09em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{text}</span>
      <div style={{ height: 1, flex: 1, background: border }} />
    </div>
  );
}

function SkeletonCard({ surface, dark, height = 240 }) {
  const shine = dark ? "#3a3a3a" : "#e8eaed";
  const base  = dark ? "#2d2d2d" : "#f1f3f4";
  return (
    <div style={{ background: surface, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ width: "100%", height: height * 0.5, background: shine, animation: "np-pulse 1.4s ease-in-out infinite" }} />
      <div style={{ padding: 16 }}>
        {[50, 100, 80].map((w, i) => (
          <div key={i} style={{ background: i === 0 ? shine : base, borderRadius: 4, height: i === 0 ? 10 : 11, width: `${w}%`, marginBottom: 10, animation: "np-pulse 1.4s ease-in-out infinite", animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  );
}