import { useState, useEffect, useCallback } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";

const COLORS = ["#00ff88", "#00ccff", "#ff6b35", "#ffcc00", "#ff3399"];
const STORAGE_KEY = "chainscope_v1";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

const defaultState = {
  walletAddress: "",
  manualEntries: [],
  aaveEntries: [],
  hlPositions: [],
};

const SCANLINE = `repeating-linear-gradient(
  0deg,
  transparent,
  transparent 2px,
  rgba(0,255,136,0.015) 2px,
  rgba(0,255,136,0.015) 4px
)`;

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --green: #00ff88;
    --cyan: #00ccff;
    --red: #ff3333;
    --yellow: #ffcc00;
    --orange: #ff6b35;
    --bg: #030a06;
    --bg2: #060f09;
    --bg3: #0a1a0e;
    --border: #0d2b14;
    --text: #a0ffb8;
    --dim: #2a5c38;
  }
  html, body, #root { height: 100%; }
  body { background: var(--bg); color: var(--text); font-family: 'Share Tech Mono', monospace; }
  .dashboard { min-height: 100vh; background: var(--bg); position: relative; }
  .scanline { position: fixed; inset: 0; background: ${SCANLINE}; pointer-events: none; z-index: 1000; }
  .header { border-bottom: 1px solid var(--border); padding: 16px 24px; display: flex; align-items: center; justify-content: space-between; background: rgba(0,255,136,0.02); }
  .logo { font-family: 'Orbitron', monospace; font-size: 18px; font-weight: 900; color: var(--green); letter-spacing: 4px; text-shadow: 0 0 20px rgba(0,255,136,0.5); }
  .logo span { color: var(--cyan); }
  .sys-info { font-size: 11px; color: var(--dim); letter-spacing: 2px; text-align: right; line-height: 1.6; }
  .live { color: var(--green); }
  .nav { display: flex; border-bottom: 1px solid var(--border); background: var(--bg2); overflow-x: auto; }
  .nav-btn { padding: 12px 20px; background: none; border: none; border-right: 1px solid var(--border); color: var(--dim); font-family: 'Share Tech Mono', monospace; font-size: 12px; letter-spacing: 2px; cursor: pointer; transition: all 0.15s; text-transform: uppercase; white-space: nowrap; }
  .nav-btn:hover { color: var(--green); background: rgba(0,255,136,0.05); }
  .nav-btn.active { color: var(--green); background: rgba(0,255,136,0.08); border-bottom: 2px solid var(--green); }
  .content { padding: 20px 24px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  @media (max-width: 900px) { .grid-4 { grid-template-columns: 1fr 1fr; } .grid-3 { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 600px) { .grid-4, .grid-2, .grid-3 { grid-template-columns: 1fr; } .content { padding: 12px; } }
  .card { background: var(--bg2); border: 1px solid var(--border); padding: 16px; position: relative; overflow: hidden; }
  .card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--green), transparent); opacity: 0.4; }
  .card-label { font-size: 10px; letter-spacing: 3px; color: var(--dim); text-transform: uppercase; margin-bottom: 8px; }
  .card-value { font-family: 'Orbitron', monospace; font-size: 22px; font-weight: 700; color: var(--green); word-break: break-all; }
  .card-value.red { color: var(--red); }
  .card-value.yellow { color: var(--yellow); }
  .card-value.cyan { color: var(--cyan); }
  .card-sub { font-size: 11px; color: var(--dim); margin-top: 4px; }
  .card-sub.up { color: var(--green); }
  .card-sub.down { color: var(--red); }
  .section-title { font-family: 'Orbitron', monospace; font-size: 11px; letter-spacing: 4px; color: var(--dim); text-transform: uppercase; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
  .chart-card { background: var(--bg2); border: 1px solid var(--border); padding: 16px; margin-bottom: 16px; }
  .table-wrap { overflow-x: auto; }
  .table { width: 100%; border-collapse: collapse; font-size: 12px; min-width: 500px; }
  .table th { text-align: left; padding: 8px 10px; font-size: 10px; letter-spacing: 2px; color: var(--dim); border-bottom: 1px solid var(--border); font-weight: normal; white-space: nowrap; }
  .table td { padding: 8px 10px; border-bottom: 1px solid rgba(13,43,20,0.5); color: var(--text); white-space: nowrap; }
  .table tr:hover td { background: rgba(0,255,136,0.03); }
  .badge { display: inline-block; padding: 2px 8px; font-size: 10px; letter-spacing: 1px; }
  .badge-long { background: rgba(0,255,136,0.15); color: var(--green); border: 1px solid rgba(0,255,136,0.3); }
  .badge-short { background: rgba(255,51,51,0.15); color: var(--red); border: 1px solid rgba(255,51,51,0.3); }
  .badge-auto { background: rgba(0,204,255,0.15); color: var(--cyan); border: 1px solid rgba(0,204,255,0.3); }
  .badge-manual { background: rgba(255,204,0,0.1); color: var(--yellow); border: 1px solid rgba(255,204,0,0.3); }
  .btn { padding: 8px 16px; background: none; border: 1px solid var(--green); color: var(--green); font-family: 'Share Tech Mono', monospace; font-size: 11px; letter-spacing: 2px; cursor: pointer; text-transform: uppercase; transition: all 0.15s; }
  .btn:hover { background: rgba(0,255,136,0.1); box-shadow: 0 0 10px rgba(0,255,136,0.2); }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn-sm { padding: 4px 10px; font-size: 10px; }
  .btn-danger { border-color: var(--red); color: var(--red); }
  .btn-danger:hover { background: rgba(255,51,51,0.1); }
  .btn-cyan { border-color: var(--cyan); color: var(--cyan); }
  .btn-cyan:hover { background: rgba(0,204,255,0.1); }
  .input { background: var(--bg3); border: 1px solid var(--border); color: var(--text); font-family: 'Share Tech Mono', monospace; font-size: 12px; padding: 8px 12px; width: 100%; outline: none; }
  .input:focus { border-color: var(--green); box-shadow: 0 0 8px rgba(0,255,136,0.15); }
  .modal { position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 500; display: flex; align-items: center; justify-content: center; padding: 16px; }
  .modal-box { background: var(--bg2); border: 1px solid var(--green); padding: 24px; width: 420px; max-width: 100%; box-shadow: 0 0 40px rgba(0,255,136,0.15); max-height: 90vh; overflow-y: auto; }
  .modal-title { font-family: 'Orbitron', monospace; font-size: 14px; letter-spacing: 3px; color: var(--green); margin-bottom: 20px; }
  .form-row { margin-bottom: 12px; }
  .form-label { font-size: 10px; letter-spacing: 2px; color: var(--dim); margin-bottom: 4px; display: block; }
  .error-bar { background: rgba(255,51,51,0.1); border: 1px solid var(--red); color: var(--red); padding: 8px 12px; font-size: 11px; margin-bottom: 12px; }
  .success-bar { background: rgba(0,255,136,0.08); border: 1px solid var(--green); color: var(--green); padding: 8px 12px; font-size: 11px; margin-bottom: 12px; }
  .wallet-bar { display: flex; gap: 8px; margin-bottom: 12px; align-items: center; flex-wrap: wrap; }
  .pnl-pos { color: var(--green); }
  .pnl-neg { color: var(--red); }
  .no-data { color: var(--dim); font-size: 12px; letter-spacing: 2px; text-align: center; padding: 32px; }
  .tooltip-box { background: #0a1a0e; border: 1px solid #0d2b14; padding: 8px 12px; font-family: 'Share Tech Mono', monospace; font-size: 11px; color: #a0ffb8; }
  .divider { border: none; border-top: 1px solid var(--border); margin: 20px 0; }
`;

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="tooltip-box">
      <div style={{ color: "#2a5c38", marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(2) : p.value}
        </div>
      ))}
    </div>
  );
};

export default function App() {
  const [state, setState] = useState(() => loadData() || defaultState);
  const [activeTab, setActiveTab] = useState("overview");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [fetchSuccess, setFetchSuccess] = useState("");
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [showAddAave, setShowAddAave] = useState(false);
  const [newEntry, setNewEntry] = useState({ date: new Date().toISOString().slice(0, 10), portfolioValue: "", pnl: "", asset: "ETH", notes: "" });
  const [newAave, setNewAave] = useState({ date: new Date().toISOString().slice(0, 10), supplied: "", borrowed: "", healthFactor: "", apy: "", asset: "USDC" });
  const [blink, setBlink] = useState(true);
  const [time, setTime] = useState(new Date());

  useEffect(() => { saveData(state); }, [state]);
  useEffect(() => {
    const t1 = setInterval(() => setBlink(b => !b), 600);
    const t2 = setInterval(() => setTime(new Date()), 1000);
    return () => { clearInterval(t1); clearInterval(t2); };
  }, []);

  const flash = (msg, isError = false) => {
    if (isError) { setFetchError(msg); setFetchSuccess(""); }
    else { setFetchSuccess(msg); setFetchError(""); }
    setTimeout(() => { setFetchError(""); setFetchSuccess(""); }, 5000);
  };

  const fetchHyperliquid = useCallback(async () => {
    if (!state.walletAddress) { flash("Enter a wallet address first", true); return; }
    setFetching(true);
    try {
      const res = await fetch("https://api.hyperliquid.xyz/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "clearinghouseState", user: state.walletAddress }),
      });
      const data = await res.json();
      const positions = (data.assetPositions || []).map(p => ({
        asset: p.position.coin,
        size: parseFloat(p.position.szi),
        entryPx: parseFloat(p.position.entryPx),
        unrealizedPnl: parseFloat(p.position.unrealizedPnl),
        leverage: p.position.leverage?.value || 1,
        side: parseFloat(p.position.szi) > 0 ? "LONG" : "SHORT",
        fetchedAt: new Date().toISOString(),
      }));
      const accountValue = parseFloat(data.marginSummary?.accountValue || 0);
      const totalPnl = positions.reduce((a, p) => a + p.unrealizedPnl, 0);
      setState(s => ({
        ...s,
        hlPositions: positions,
        manualEntries: [...s.manualEntries, {
          id: Date.now(),
          date: new Date().toISOString().slice(0, 10),
          portfolioValue: accountValue,
          pnl: totalPnl,
          asset: "HL_AUTO",
          notes: `Auto-fetched — ${positions.length} positions`,
          source: "auto",
        }],
      }));
      flash(`Fetched ${positions.length} positions from Hyperliquid`);
    } catch (e) {
      flash("Hyperliquid fetch failed: " + e.message, true);
    }
    setFetching(false);
  }, [state.walletAddress]);

  const fetchAave = useCallback(async () => {
    if (!state.walletAddress) { flash("Enter a wallet address first", true); return; }
    setFetching(true);
    try {
      const query = `{
        userReserves(where: { user: "${state.walletAddress.toLowerCase()}" }) {
          currentATokenBalance
          currentVariableDebt
          reserve { symbol liquidityRate decimals }
        }
      }`;
      const res = await fetch("https://api.thegraph.com/subgraphs/name/aave/protocol-v2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const json = await res.json();
      const reserves = json?.data?.userReserves || [];
      const active = reserves.filter(r => parseFloat(r.currentATokenBalance) > 0 || parseFloat(r.currentVariableDebt) > 0);
      if (active.length === 0) { flash("No active Aave V2 positions found for this address", true); setFetching(false); return; }
      let totalSupplied = 0, totalBorrowed = 0, weightedApy = 0;
      active.forEach(r => {
        const dec = parseInt(r.reserve.decimals || 18);
        const supplied = parseFloat(r.currentATokenBalance) / Math.pow(10, dec);
        const borrowed = parseFloat(r.currentVariableDebt) / Math.pow(10, dec);
        const apy = parseFloat(r.reserve.liquidityRate) / 1e27 * 100;
        totalSupplied += supplied;
        totalBorrowed += borrowed;
        weightedApy += apy * supplied;
      });
      const avgApy = totalSupplied > 0 ? weightedApy / totalSupplied : 0;
      const hf = totalBorrowed > 0 ? (totalSupplied * 0.8) / totalBorrowed : 999;
      setState(s => ({
        ...s,
        aaveEntries: [...s.aaveEntries, {
          id: Date.now(),
          date: new Date().toISOString().slice(0, 10),
          supplied: totalSupplied.toFixed(2),
          borrowed: totalBorrowed.toFixed(2),
          healthFactor: hf > 100 ? "999" : hf.toFixed(2),
          apy: avgApy.toFixed(2),
          asset: "MULTI",
          source: "auto",
        }],
      }));
      flash("Aave positions fetched successfully");
    } catch (e) {
      flash("Aave fetch failed: " + e.message, true);
    }
    setFetching(false);
  }, [state.walletAddress]);

  const addManualEntry = () => {
    if (!newEntry.portfolioValue) return;
    setState(s => ({
      ...s,
      manualEntries: [...s.manualEntries, {
        ...newEntry,
        id: Date.now(),
        source: "manual",
        portfolioValue: parseFloat(newEntry.portfolioValue) || 0,
        pnl: parseFloat(newEntry.pnl) || 0,
      }],
    }));
    setShowAddEntry(false);
    setNewEntry({ date: new Date().toISOString().slice(0, 10), portfolioValue: "", pnl: "", asset: "ETH", notes: "" });
  };

  const addAaveEntry = () => {
    setState(s => ({
      ...s,
      aaveEntries: [...s.aaveEntries, { ...newAave, id: Date.now(), source: "manual" }],
    }));
    setShowAddAave(false);
    setNewAave({ date: new Date().toISOString().slice(0, 10), supplied: "", borrowed: "", healthFactor: "", apy: "", asset: "USDC" });
  };

  const deleteEntry = id => setState(s => ({ ...s, manualEntries: s.manualEntries.filter(e => e.id !== id) }));
  const deleteAave = id => setState(s => ({ ...s, aaveEntries: s.aaveEntries.filter(e => e.id !== id) }));
  const clearAll = () => { if (window.confirm("Clear ALL data? This cannot be undone.")) { setState(defaultState); } };

  const sorted = [...state.manualEntries].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  const prev = sorted[sorted.length - 2];
  const totalValue = latest?.portfolioValue || 0;
  const dayChange = latest && prev ? latest.portfolioValue - prev.portfolioValue : 0;
  const dayChangePct = prev?.portfolioValue ? (dayChange / prev.portfolioValue * 100) : 0;
  const totalPnl = sorted.reduce((a, e) => a + (e.pnl || 0), 0);

  const aaveSorted = [...state.aaveEntries].sort((a, b) => a.date.localeCompare(b.date));
  const latestAave = aaveSorted[aaveSorted.length - 1];
  const avgApy = latestAave?.apy || 0;
  const healthFactor = latestAave?.healthFactor || null;
  const hfNum = parseFloat(healthFactor);
  const hfColor = !healthFactor ? "var(--dim)" : hfNum >= 2 ? "var(--green)" : hfNum >= 1.5 ? "var(--yellow)" : "var(--red)";
  const hfLabel = !healthFactor ? "NO DATA" : hfNum >= 999 ? "∞ SAFE" : hfNum >= 2 ? "SAFE" : hfNum >= 1.5 ? "CAUTION" : "DANGER";

  const allocationData = state.hlPositions.length > 0
    ? state.hlPositions.map(p => ({ name: p.asset, value: Math.abs(p.size * p.entryPx) }))
    : [];

  const pnlChartData = sorted.map(e => ({ date: e.date.slice(5), pnl: e.pnl, value: e.portfolioValue }));
  const aaveChartData = aaveSorted.map(e => ({ date: e.date.slice(5), apy: parseFloat(e.apy), supplied: parseFloat(e.supplied) }));

  const fmt = n => n == null ? "—" : `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtPct = n => `${n >= 0 ? "+" : ""}${Number(n).toFixed(2)}%`;

  return (
    <>
      <style>{css}</style>
      <div className="dashboard">
        <div className="scanline" />

        {/* HEADER */}
        <div className="header">
          <div>
            <div className="logo">CHAIN<span>SCOPE</span></div>
            <div className="sys-info" style={{ marginTop: 4 }}>PORTFOLIO TERMINAL v2.1</div>
          </div>
          <div className="sys-info">
            <div className="live">{blink ? "● LIVE" : "○ LIVE"}</div>
            <div>{time.toLocaleTimeString()}</div>
            <div>{time.toLocaleDateString()}</div>
          </div>
        </div>

        {/* WALLET BAR */}
        <div style={{ padding: "12px 24px", background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
          <div className="wallet-bar">
            <span style={{ fontSize: 10, letterSpacing: 2, color: "var(--dim)", whiteSpace: "nowrap" }}>WALLET //</span>
            <input
              className="input"
              style={{ flex: 1, maxWidth: 480 }}
              placeholder="0x... enter EVM wallet address"
              value={state.walletAddress}
              onChange={e => setState(s => ({ ...s, walletAddress: e.target.value }))}
            />
            <button className="btn btn-cyan btn-sm" disabled={fetching} onClick={fetchHyperliquid}>
              {fetching ? "LOADING..." : "↯ HYPERLIQUID"}
            </button>
            <button className="btn btn-sm" disabled={fetching} onClick={fetchAave}>
              {fetching ? "..." : "↯ AAVE"}
            </button>
          </div>
          {fetchError && <div className="error-bar">⚠ {fetchError}</div>}
          {fetchSuccess && <div className="success-bar">✓ {fetchSuccess}</div>}
        </div>

        {/* NAV */}
        <div className="nav">
          {["overview", "hyperliquid", "aave", "history"].map(t => (
            <button key={t} className={`nav-btn${activeTab === t ? " active" : ""}`} onClick={() => setActiveTab(t)}>
              {t}
            </button>
          ))}
        </div>

        <div className="content">

          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <>
              <div className="grid-4">
                <div className="card">
                  <div className="card-label">Total Portfolio</div>
                  <div className="card-value">{fmt(totalValue)}</div>
                  <div className={`card-sub ${dayChange >= 0 ? "up" : "down"}`}>
                    {dayChange >= 0 ? "▲" : "▼"} {fmt(Math.abs(dayChange))} ({fmtPct(dayChangePct)}) today
                  </div>
                </div>
                <div className="card">
                  <div className="card-label">Cumulative PnL</div>
                  <div className={`card-value${totalPnl < 0 ? " red" : ""}`}>{fmt(totalPnl)}</div>
                  <div className="card-sub">{sorted.length} snapshots logged</div>
                </div>
                <div className="card">
                  <div className="card-label">Aave Net APY</div>
                  <div className="card-value cyan">{avgApy ? `${parseFloat(avgApy).toFixed(2)}%` : "—"}</div>
                  <div className="card-sub">Latest passive yield</div>
                </div>
                <div className="card">
                  <div className="card-label">Health Factor</div>
                  <div className="card-value" style={{ color: hfColor }}>
                    {healthFactor ? (hfNum >= 999 ? "∞" : healthFactor) : "—"}
                  </div>
                  <div className="card-sub" style={{ color: hfColor }}>{hfLabel}</div>
                </div>
              </div>

              <div className="grid-2">
                <div className="chart-card">
                  <div className="section-title">Portfolio Value Over Time</div>
                  {pnlChartData.length > 1 ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <AreaChart data={pnlChartData}>
                        <defs>
                          <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#00ff88" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="value" stroke="#00ff88" strokeWidth={2} fill="url(#gv)" name="value" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : <div className="no-data">// ADD ENTRIES TO SEE CHART</div>}
                </div>

                <div className="chart-card">
                  <div className="section-title">HL Position Allocation</div>
                  {allocationData.length > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height={150}>
                        <PieChart>
                          <Pie data={allocationData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" nameKey="name">
                            {allocationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                        {allocationData.map((d, i) => (
                          <span key={i} style={{ fontSize: 10, color: COLORS[i % COLORS.length], letterSpacing: 1 }}>
                            ■ {d.name}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : <div className="no-data">// FETCH HL TO SEE ALLOCATION</div>}
                </div>
              </div>

              <div className="chart-card">
                <div className="section-title">Daily PnL</div>
                {pnlChartData.length > 1 ? (
                  <ResponsiveContainer width="100%" height={140}>
                    <AreaChart data={pnlChartData}>
                      <defs>
                        <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00ccff" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#00ccff" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="pnl" stroke="#00ccff" strokeWidth={2} fill="url(#gp)" name="pnl" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <div className="no-data">// NO DATA</div>}
              </div>
            </>
          )}

          {/* HYPERLIQUID */}
          {activeTab === "hyperliquid" && (
            <>
              <div className="section-title">
                <span>Open Positions (Live)</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-cyan" onClick={fetchHyperliquid} disabled={fetching}>{fetching ? "..." : "↯ REFRESH"}</button>
                  <button className="btn btn-sm" onClick={() => setShowAddEntry(true)}>+ MANUAL</button>
                </div>
              </div>
              <div className="chart-card" style={{ padding: 0 }}>
                {state.hlPositions.length > 0 ? (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr><th>ASSET</th><th>SIDE</th><th>SIZE</th><th>ENTRY PX</th><th>UNREAL PNL</th><th>LEVERAGE</th><th>FETCHED</th></tr>
                      </thead>
                      <tbody>
                        {state.hlPositions.map((p, i) => (
                          <tr key={i}>
                            <td style={{ color: "var(--green)", fontWeight: "bold" }}>{p.asset}</td>
                            <td><span className={`badge badge-${p.side.toLowerCase()}`}>{p.side}</span></td>
                            <td>{Math.abs(p.size).toFixed(4)}</td>
                            <td>{fmt(p.entryPx)}</td>
                            <td className={p.unrealizedPnl >= 0 ? "pnl-pos" : "pnl-neg"}>
                              {p.unrealizedPnl >= 0 ? "+" : ""}{fmt(p.unrealizedPnl)}
                            </td>
                            <td style={{ color: "var(--yellow)" }}>{p.leverage}x</td>
                            <td style={{ color: "var(--dim)", fontSize: 10 }}>{new Date(p.fetchedAt).toLocaleTimeString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="no-data">// NO POSITIONS — ENTER WALLET & FETCH, OR ADD MANUALLY</div>}
              </div>

              <div className="section-title" style={{ marginTop: 20 }}>
                <span>Manual PnL Log</span>
                <button className="btn btn-sm" onClick={() => setShowAddEntry(true)}>+ ADD ENTRY</button>
              </div>
              <div className="chart-card" style={{ padding: 0 }}>
                {sorted.length > 0 ? (
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>DATE</th><th>ASSET</th><th>VALUE</th><th>PNL</th><th>SOURCE</th><th>NOTES</th><th></th></tr></thead>
                      <tbody>
                        {[...sorted].reverse().map(e => (
                          <tr key={e.id}>
                            <td style={{ color: "var(--dim)" }}>{e.date}</td>
                            <td style={{ color: "var(--cyan)" }}>{e.asset}</td>
                            <td>{fmt(e.portfolioValue)}</td>
                            <td className={e.pnl >= 0 ? "pnl-pos" : "pnl-neg"}>{e.pnl >= 0 ? "+" : ""}{fmt(e.pnl)}</td>
                            <td><span className={`badge badge-${e.source}`}>{e.source}</span></td>
                            <td style={{ color: "var(--dim)", fontSize: 11, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis" }}>{e.notes}</td>
                            <td><button className="btn btn-sm btn-danger" onClick={() => deleteEntry(e.id)}>✕</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="no-data">// NO ENTRIES YET</div>}
              </div>
            </>
          )}

          {/* AAVE */}
          {activeTab === "aave" && (
            <>
              <div className="grid-3">
                <div className="card">
                  <div className="card-label">Total Supplied</div>
                  <div className="card-value cyan">{latestAave ? fmt(latestAave.supplied) : "—"}</div>
                  <div className="card-sub">Latest snapshot</div>
                </div>
                <div className="card">
                  <div className="card-label">Total Borrowed</div>
                  <div className="card-value yellow">{latestAave ? fmt(latestAave.borrowed) : "—"}</div>
                  <div className="card-sub">Outstanding debt</div>
                </div>
                <div className="card">
                  <div className="card-label">Health Factor</div>
                  <div className="card-value" style={{ color: hfColor }}>
                    {healthFactor ? (hfNum >= 999 ? "∞" : healthFactor) : "—"}
                  </div>
                  <div className="card-sub" style={{ color: hfColor }}>{hfLabel}</div>
                </div>
              </div>

              <div className="grid-2">
                <div className="chart-card">
                  <div className="section-title">APY Over Time</div>
                  {aaveChartData.length > 1 ? (
                    <ResponsiveContainer width="100%" height={160}>
                      <LineChart data={aaveChartData}>
                        <XAxis dataKey="date" tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line type="monotone" dataKey="apy" stroke="#00ccff" strokeWidth={2} dot={false} name="APY %" />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : <div className="no-data">// NEED 2+ ENTRIES</div>}
                </div>
                <div className="chart-card">
                  <div className="section-title">Supplied Over Time</div>
                  {aaveChartData.length > 1 ? (
                    <ResponsiveContainer width="100%" height={160}>
                      <AreaChart data={aaveChartData}>
                        <defs>
                          <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ffcc00" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#ffcc00" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#2a5c38", fontSize: 10, fontFamily: "Share Tech Mono" }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="supplied" stroke="#ffcc00" strokeWidth={2} fill="url(#gs)" name="supplied $" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : <div className="no-data">// NEED 2+ ENTRIES</div>}
                </div>
              </div>

              <div className="section-title">
                <span>Aave Snapshots</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-sm btn-cyan" onClick={fetchAave} disabled={fetching}>↯ FETCH</button>
                  <button className="btn btn-sm" onClick={() => setShowAddAave(true)}>+ MANUAL</button>
                </div>
              </div>
              <div className="chart-card" style={{ padding: 0 }}>
                {aaveSorted.length > 0 ? (
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>DATE</th><th>ASSET</th><th>SUPPLIED</th><th>BORROWED</th><th>HEALTH</th><th>APY %</th><th>SOURCE</th><th></th></tr></thead>
                      <tbody>
                        {[...aaveSorted].reverse().map(e => {
                          const hf = parseFloat(e.healthFactor);
                          const c = hf >= 999 ? "var(--green)" : hf >= 2 ? "var(--green)" : hf >= 1.5 ? "var(--yellow)" : "var(--red)";
                          return (
                            <tr key={e.id}>
                              <td style={{ color: "var(--dim)" }}>{e.date}</td>
                              <td style={{ color: "var(--cyan)" }}>{e.asset}</td>
                              <td>{fmt(e.supplied)}</td>
                              <td style={{ color: "var(--yellow)" }}>{fmt(e.borrowed)}</td>
                              <td style={{ color: c }}>{hf >= 999 ? "∞" : e.healthFactor}</td>
                              <td style={{ color: "var(--cyan)" }}>{e.apy}%</td>
                              <td><span className={`badge badge-${e.source}`}>{e.source}</span></td>
                              <td><button className="btn btn-sm btn-danger" onClick={() => deleteAave(e.id)}>✕</button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="no-data">// NO DATA — FETCH OR ADD MANUALLY</div>}
              </div>
            </>
          )}

          {/* HISTORY */}
          {activeTab === "history" && (
            <>
              <div className="section-title">
                <span>All Snapshots</span>
                <button className="btn btn-sm btn-danger" onClick={clearAll}>⚠ CLEAR ALL</button>
              </div>
              <div className="chart-card" style={{ padding: 0 }}>
                {sorted.length > 0 ? (
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>DATE</th><th>ASSET</th><th>VALUE</th><th>PNL</th><th>DAY CHANGE</th><th>SOURCE</th><th>NOTES</th></tr></thead>
                      <tbody>
                        {[...sorted].reverse().map((e, i, arr) => {
                          const prevE = arr[i + 1];
                          const chg = prevE ? e.portfolioValue - prevE.portfolioValue : null;
                          return (
                            <tr key={e.id}>
                              <td style={{ color: "var(--dim)" }}>{e.date}</td>
                              <td style={{ color: "var(--cyan)" }}>{e.asset}</td>
                              <td style={{ color: "var(--green)" }}>{fmt(e.portfolioValue)}</td>
                              <td className={e.pnl >= 0 ? "pnl-pos" : "pnl-neg"}>{e.pnl >= 0 ? "+" : ""}{fmt(e.pnl)}</td>
                              <td>{chg != null ? <span style={{ color: chg >= 0 ? "var(--green)" : "var(--red)" }}>{chg >= 0 ? "▲" : "▼"} {fmt(Math.abs(chg))}</span> : <span style={{ color: "var(--dim)" }}>—</span>}</td>
                              <td><span className={`badge badge-${e.source}`}>{e.source}</span></td>
                              <td style={{ color: "var(--dim)", fontSize: 11 }}>{e.notes}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : <div className="no-data">// NO HISTORY YET</div>}
              </div>
            </>
          )}
        </div>

        {/* MODALS */}
        {showAddEntry && (
          <div className="modal" onClick={e => e.target === e.currentTarget && setShowAddEntry(false)}>
            <div className="modal-box">
              <div className="modal-title">// ADD HL ENTRY</div>
              <div className="form-row"><label className="form-label">DATE</label><input className="input" type="date" value={newEntry.date} onChange={e => setNewEntry(n => ({ ...n, date: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">ASSET</label><input className="input" value={newEntry.asset} onChange={e => setNewEntry(n => ({ ...n, asset: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">PORTFOLIO VALUE ($)</label><input className="input" type="number" placeholder="e.g. 12500" value={newEntry.portfolioValue} onChange={e => setNewEntry(n => ({ ...n, portfolioValue: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">PNL ($)</label><input className="input" type="number" placeholder="e.g. 340 or -120" value={newEntry.pnl} onChange={e => setNewEntry(n => ({ ...n, pnl: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">NOTES</label><input className="input" placeholder="optional" value={newEntry.notes} onChange={e => setNewEntry(n => ({ ...n, notes: e.target.value }))} /></div>
              <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                <button className="btn" onClick={addManualEntry}>SAVE</button>
                <button className="btn btn-danger" onClick={() => setShowAddEntry(false)}>CANCEL</button>
              </div>
            </div>
          </div>
        )}

        {showAddAave && (
          <div className="modal" onClick={e => e.target === e.currentTarget && setShowAddAave(false)}>
            <div className="modal-box">
              <div className="modal-title">// ADD AAVE ENTRY</div>
              <div className="form-row"><label className="form-label">DATE</label><input className="input" type="date" value={newAave.date} onChange={e => setNewAave(n => ({ ...n, date: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">ASSET</label><input className="input" value={newAave.asset} onChange={e => setNewAave(n => ({ ...n, asset: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">SUPPLIED ($)</label><input className="input" type="number" placeholder="e.g. 5000" value={newAave.supplied} onChange={e => setNewAave(n => ({ ...n, supplied: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">BORROWED ($)</label><input className="input" type="number" placeholder="e.g. 2000 (0 if none)" value={newAave.borrowed} onChange={e => setNewAave(n => ({ ...n, borrowed: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">HEALTH FACTOR</label><input className="input" type="number" step="0.01" placeholder="e.g. 2.4 (leave blank if no debt)" value={newAave.healthFactor} onChange={e => setNewAave(n => ({ ...n, healthFactor: e.target.value }))} /></div>
              <div className="form-row"><label className="form-label">APY (%)</label><input className="input" type="number" step="0.01" placeholder="e.g. 4.2" value={newAave.apy} onChange={e => setNewAave(n => ({ ...n, apy: e.target.value }))} /></div>
              <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                <button className="btn" onClick={addAaveEntry}>SAVE</button>
                <button className="btn btn-danger" onClick={() => setShowAddAave(false)}>CANCEL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
