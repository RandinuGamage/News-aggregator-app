import { useEffect, useState, useRef } from "react";
import Chart from "./Charts";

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
  Politics:   { light: "#fce8e6", dark: "#5c1010", text: "#c5221f",  darkText: "#f28b82" },
  Economy:    { light: "#e6f4ea", dark: "#0d3318", text: "#137333",  darkText: "#81c995" },
  SriLanka:   { light: "#e8f0fe", dark: "#0d2a5e", text: "#1a73e8",  darkText: "#8ab4f8" },
  Technology: { light: "#f3e8fd", dark: "#2d1059", text: "#7b1fa2",  darkText: "#cf93f9" },
  Sports:     { light: "#fff3e0", dark: "#3d2000", text: "#e65100",  darkText: "#ffb74d" },
  Health:     { light: "#e0f7fa", dark: "#003d45", text: "#00796b",  darkText: "#4db6ac" },
  default:    { light: "#f1f3f4", dark: "#303134", text: "#5f6368",  darkText: "#9aa0a6" },
};

function useDark() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("theme") === "dark"; } catch { return false; }
  });
  const toggle = () => {
    setDark(d => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
      return next;
    });
  };
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, []);
  return [dark, toggle];
}

export default function App() {
  const [articles, setArticles] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [dark, toggleDark] = useDark();
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef(null);

  const bg      = dark ? "#1f1f1f" : "#f8f9fa";
  const surface = dark ? "#2d2d2d" : "#ffffff";
  const border  = dark ? "#3c3c3c" : "#e0e0e0";
  const text1   = dark ? "#e8eaed" : "#202124";
  const text2   = dark ? "#9aa0a6" : "#5f6368";
  const text3   = dark ? "#6c757d" : "#80868b";
  const blue    = "#1a73e8";
  const hdrBg   = dark ? "rgba(31,31,31,0.88)" : "rgba(255,255,255,0.90)";

  const fetchNews = async (tab = activeTab, kw = keyword) => {
    setLoading(true);
    let url = "http://localhost:3000/news";
    const params = [];
    if (tab !== "All") params.push(`category=${tab}`);
    if (kw) params.push(`keyword=${kw}`);
    if (params.length) url += "?" + params.join("&");
    try {
      const res = await fetch(url);
      setArticles(await res.json());
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchNews(); }, []);

  const hero      = articles[0];
  const cluster1  = articles.slice(1, 4);
  const featured2 = articles[4];
  const cluster2  = articles.slice(5, 8);
  const remainder = articles.slice(8);

  return (
    <div style={{ background: bg, minHeight: "100vh", fontFamily: "'Georgia', serif", transition: "background 0.2s, color 0.2s" }}>

      {/* ═══ HEADER ═══ */}
      <header style={{
        position: "sticky", top: 0, zIndex: 200,
        background: hdrBg,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        borderBottom: `1px solid ${border}`,
        boxShadow: dark ? "0 1px 6px rgba(0,0,0,0.5)" : "0 1px 4px rgba(0,0,0,0.07)",
        transition: "background 0.2s",
      }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 20px" }}>

          {/* Top bar */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", flexWrap: "wrap" }}>

            {/* Logo */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 8,
                background: "linear-gradient(135deg, #1a73e8, #7b1fa2)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17,
              }}>📰</div>
              <span style={{ fontFamily: "'Georgia', serif", fontSize: 20, fontWeight: 700, color: text1 }}>NewsPulse</span>
              <span style={{ fontFamily: "sans-serif", fontSize: 10, color: text3, borderLeft: `1px solid ${border}`, paddingLeft: 8, letterSpacing: "0.06em", textTransform: "uppercase" }}>Sri Lanka</span>
            </div>

            {/* Search bar */}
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
              <input
                ref={inputRef}
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && fetchNews(activeTab, keyword)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Search topics, sources…"
                style={{ border: "none", background: "transparent", outline: "none", fontFamily: "sans-serif", fontSize: 14, color: text1, width: "100%" }}
              />
              {keyword && (
                <button onClick={() => { setKeyword(""); fetchNews(activeTab, ""); }} style={{ border: "none", background: "none", cursor: "pointer", color: text3, fontSize: 18, padding: 0, lineHeight: 1 }}>×</button>
              )}
            </div>

            <div style={{ flex: 1 }} />

            <button onClick={() => fetchNews(activeTab, keyword)} style={{
              background: blue, color: "#fff", border: "none", borderRadius: 20,
              padding: "8px 18px", fontFamily: "sans-serif", fontWeight: 600, fontSize: 13,
              cursor: "pointer", flexShrink: 0,
            }}>Search</button>

            <button onClick={toggleDark} style={{
              border: `1px solid ${border}`, borderRadius: "50%", width: 36, height: 36,
              background: surface, cursor: "pointer", fontSize: 16,
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              transition: "background 0.2s",
            }}>{dark ? "☀️" : "🌙"}</button>
          </div>

          {/* Tab bar */}
          <nav style={{ display: "flex", overflowX: "auto", scrollbarWidth: "none", borderTop: `1px solid ${border}`, gap: 2 }}>
            {tabs.map(tab => {
              const active = activeTab === tab;
              return (
                <button key={tab} onClick={() => { setActiveTab(tab); fetchNews(tab, keyword); }} style={{
                  border: "none", background: "none", cursor: "pointer",
                  padding: "11px 14px",
                  fontFamily: "sans-serif", fontSize: 14,
                  fontWeight: active ? 700 : 400,
                  color: active ? blue : text2,
                  borderBottom: `2.5px solid ${active ? blue : "transparent"}`,
                  whiteSpace: "nowrap",
                  display: "flex", alignItems: "center", gap: 5,
                  transition: "color 0.15s",
                  marginBottom: -1,
                }}>
                  <span>{TAB_META[tab].icon}</span>
                  <span>{TAB_META[tab].label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ═══ MAIN CONTENT ═══ */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>

        {/* Chart panel */}
        {activeTab === "All" && articles.length > 0 && !loading && (
          <section style={{
            background: surface, borderRadius: 12, border: `1px solid ${border}`,
            padding: "20px 24px", marginBottom: 28, transition: "background 0.2s",
          }}>
            <div style={{ fontFamily: "sans-serif", fontSize: 11, fontWeight: 700, color: text3, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 14 }}>
              Coverage overview
            </div>
            <Chart articles={articles} />
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px,1fr))", gap: 16 }}>
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} surface={surface} dark={dark} />)}
          </div>
        )}

        {/* Empty */}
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
              headline={activeTab === "All" ? "Top stories" : TAB_META[activeTab].label}
              hero={hero} cluster={cluster1}
              surface={surface} border={border} text1={text1} text2={text2} text3={text3} dark={dark} blue={blue}
            />

            {featured2 && (
              <StoryBlock
                headline="More stories"
                hero={featured2} cluster={cluster2}
                surface={surface} border={border} text1={text1} text2={text2} text3={text3} dark={dark} blue={blue}
              />
            )}

            {remainder.length > 0 && (
              <>
                <SectionLabel text="Latest" text3={text3} border={border} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px,1fr))", gap: 14 }}>
                  {remainder.map((a, i) => (
                    <SmallCard key={i} article={a} surface={surface} border={border} text1={text1} text3={text3} dark={dark} blue={blue} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>

      <footer style={{ borderTop: `1px solid ${border}`, textAlign: "center", padding: "24px 16px", fontFamily: "sans-serif", fontSize: 12, color: text3, marginTop: 48 }}>
        © {new Date().getFullYear()} NewsPulse · Sri Lanka Edition
      </footer>

      <style>{`* { box-sizing: border-box; } ::-webkit-scrollbar { display: none; }`}</style>
    </div>
  );
}

/* ── Story Block: hero left + compact list right ── */
function StoryBlock({ headline, hero, cluster, surface, border, text1, text2, text3, dark, blue }) {
  if (!hero) return null;
  return (
    <section style={{ marginBottom: 32 }}>
      <SectionLabel text={headline} text3={text3} border={border} />
      <div className="story-block" style={{
        display: "grid",
        gridTemplateColumns: "minmax(0,1.7fr) minmax(0,1fr)",
        background: surface,
        borderRadius: 14,
        border: `1px solid ${border}`,
        overflow: "hidden",
        transition: "background 0.2s",
      }}>
        <HeroCard article={hero} text1={text1} text3={text3} dark={dark} blue={blue} border={border} surface={surface} />
        <div style={{ borderLeft: `1px solid ${border}`, display: "flex", flexDirection: "column" }}>
          {cluster.map((a, i) => (
            <ClusterRow key={i} article={a} last={i === cluster.length - 1} text1={text1} text3={text3} dark={dark} border={border} />
          ))}
        </div>
      </div>
      <style>{`
        @media(max-width:660px){
          .story-block { display: block !important; }
          .story-block > div:last-child { border-left: none !important; border-top: 1px solid ${border}; }
        }
      `}</style>
    </section>
  );
}

/* ── Hero Card ── */
function HeroCard({ article, text1, text3, dark, blue, border }) {
  const [hov, setHov] = useState(false);
  const cat = CAT_COLORS[article.category] || CAT_COLORS.default;
  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        padding: "26px 28px 22px", display: "flex", flexDirection: "column", justifyContent: "space-between",
        background: hov ? (dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.014)") : "transparent",
        transition: "background 0.15s", cursor: "default",
      }}
    >
      <div>
        <CatBadge category={article.category} dark={dark} cat={cat} />
        <div style={{ marginTop: 14, fontFamily: "'Georgia', serif", fontSize: "clamp(17px,2vw,23px)", fontWeight: 700, color: text1, lineHeight: 1.4 }}>
          {article.title}
        </div>
        <div style={{ marginTop: 10, fontFamily: "sans-serif", fontSize: 13, color: text3, display: "flex", alignItems: "center", gap: 6 }}>
          <Dot color={text3} /> {article.source}
        </div>
      </div>
      <a
        href={article.url} target="_blank" rel="noopener noreferrer"
        style={{
          marginTop: 22, display: "inline-flex", alignItems: "center", gap: 6,
          background: blue, color: "#fff", textDecoration: "none",
          borderRadius: 20, padding: "9px 18px",
          fontFamily: "sans-serif", fontSize: 13, fontWeight: 600, width: "fit-content",
        }}
      >
        Read full story →
      </a>
    </div>
  );
}

/* ── Cluster Row ── */
function ClusterRow({ article, last, text1, text3, dark, border }) {
  const [hov, setHov] = useState(false);
  const cat = CAT_COLORS[article.category] || CAT_COLORS.default;
  return (
    <a
      href={article.url} target="_blank" rel="noopener noreferrer"
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        display: "block", textDecoration: "none", flex: 1,
        padding: "18px 20px",
        borderBottom: last ? "none" : `1px solid ${border}`,
        background: hov ? (dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)") : "transparent",
        transition: "background 0.15s",
      }}
    >
      <CatBadge category={article.category} dark={dark} cat={cat} small />
      <div style={{ fontFamily: "'Georgia', serif", fontSize: 15, fontWeight: 600, color: text1, lineHeight: 1.45, marginTop: 8 }}>
        {article.title}
      </div>
      <div style={{ fontFamily: "sans-serif", fontSize: 12, color: text3, marginTop: 6, display: "flex", alignItems: "center", gap: 5 }}>
        <Dot color={text3} size={5} /> {article.source}
      </div>
    </a>
  );
}

/* ── Small Card ── */
function SmallCard({ article, surface, border, text1, text3, dark, blue }) {
  const [hov, setHov] = useState(false);
  const cat = CAT_COLORS[article.category] || CAT_COLORS.default;
  return (
    <div
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        background: surface, borderRadius: 12, border: `1px solid ${border}`,
        display: "flex", flexDirection: "column",
        boxShadow: hov ? (dark ? "0 4px 20px rgba(0,0,0,0.5)" : "0 4px 16px rgba(0,0,0,0.1)") : "none",
        transform: hov ? "translateY(-2px)" : "none",
        transition: "box-shadow 0.2s, transform 0.15s, background 0.2s",
      }}
    >
      <div style={{ padding: "18px 18px 0" }}>
        <CatBadge category={article.category} dark={dark} cat={cat} small />
        <div style={{ fontFamily: "'Georgia', serif", fontSize: 15, fontWeight: 700, color: text1, lineHeight: 1.45, margin: "10px 0 6px" }}>
          {article.title}
        </div>
        <div style={{ fontFamily: "sans-serif", fontSize: 12, color: text3, display: "flex", alignItems: "center", gap: 5 }}>
          <Dot color={text3} size={5} /> {article.source}
        </div>
      </div>
      <div style={{ padding: "14px 18px 18px", marginTop: "auto" }}>
        <a
          href={article.url} target="_blank" rel="noopener noreferrer"
          style={{
            fontFamily: "sans-serif", fontSize: 13, fontWeight: 600,
            color: hov ? (dark ? "#8ab4f8" : "#1557b0") : blue,
            textDecoration: "none", display: "flex", alignItems: "center", gap: 4, transition: "color 0.15s",
          }}
        >
          Read more
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
          </svg>
        </a>
      </div>
    </div>
  );
}

/* ── Helpers ── */
function CatBadge({ category, dark, cat, small }) {
  return (
    <span style={{
      background: dark ? cat.dark : cat.light,
      color: dark ? cat.darkText : cat.text,
      fontFamily: "sans-serif", fontWeight: 700, letterSpacing: "0.03em",
      fontSize: small ? 10 : 11, padding: small ? "2px 8px" : "3px 10px", borderRadius: 20,
    }}>
      {category === "SriLanka" ? "Sri Lanka" : category}
    </span>
  );
}

function Dot({ color, size = 6 }) {
  return <span style={{ width: size, height: size, borderRadius: "50%", background: color, display: "inline-block", flexShrink: 0 }} />;
}

function SectionLabel({ text, text3, border }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 14px" }}>
      <span style={{ fontFamily: "sans-serif", fontSize: 11, fontWeight: 700, color: text3, letterSpacing: "0.09em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{text}</span>
      <div style={{ height: 1, flex: 1, background: border }} />
    </div>
  );
}

function SkeletonCard({ surface, dark }) {
  const shine = dark ? "#3a3a3a" : "#e8eaed";
  const base  = dark ? "#2d2d2d" : "#f1f3f4";
  return (
    <div style={{ background: surface, borderRadius: 12, padding: 20, height: 150 }}>
      <style>{`@keyframes np-pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
      {[60, 100, 80].map((w, i) => (
        <div key={i} style={{ background: i === 0 ? shine : base, borderRadius: 4, height: i === 0 ? 12 : 10, width: `${w}%`, marginBottom: 10, animation: "np-pulse 1.4s ease-in-out infinite", animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  );
}