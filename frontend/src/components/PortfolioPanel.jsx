import React, { useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, AreaChart, Area, XAxis } from "recharts";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

function CustomTooltip({ active, payload, label, C }) {
  if (!active || !payload?.length) return null
  const val = payload[0].value
  const displayVal = val > 1000 ? fmt(val) : `${val}%`
  const title = payload[0].name || label || "Value"
  return (
    <div style={{ background: C.card, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 12px" }}>
      <div style={{ color: C.goldLight, fontWeight:600, fontSize:12 }}>{title}</div>
      <div style={{ color: C.text, fontWeight:700, fontSize:14 }}>{displayVal}</div>
    </div>
  )
}

function fmt(n) {
  if (!n) return "₹0"
  if (n >= 10000000) return `₹${(n/10000000).toFixed(1)}Cr`
  if (n >= 100000)   return `₹${(n/100000).toFixed(1)}L`
  if (n >= 1000)     return `₹${(n/1000).toFixed(0)}K`
  return `₹${n}`
}

export default function PortfolioPanel({ portfolio, sip, taxSaving, projection, actions, C, onSyncBank }) {
  const [email, setEmail] = useState("")
  const [showEmailInput, setShowEmailInput] = useState(false)
  const [emailStatus, setEmailStatus] = useState("")
  const [bankSyncStatus, setBankSyncStatus] = useState("idle")
  const [completedTasks, setCompletedTasks] = useState([])
  const [marketScenario, setMarketScenario] = useState("neutral") // bear, neutral, bull
  const [marketData, setMarketData] = useState([
    { name: "Nifty 50 Index", value: "13–15%", color: C.primary },
    { name: "Mid Cap 150", value: "16–20%", color: C.gold },
    { name: "PPF (Guaranteed)", value: "7.1%", color: C.blue },
    { name: "Gold (SGB)", value: "10–12%", color: "#EAB308" }
  ])

  const baseUrl = import.meta.env.VITE_API_BASE_URL || "";

  useEffect(() => {
    async function fetchLiveMarkets() {
      try {
        // Fetch SBI Blue Chip (120716) and NIFTY50 as examples
        const [res1, res2] = await Promise.all([
          fetch(`${baseUrl}/api/market-data/120716`).then(r => r.json()),
          fetch(`${baseUrl}/api/market-data/NIFTY50`).then(r => r.json())
        ]);
        
        let newMarkets = [...marketData];
        if (res1 && res1.nav) {
          const fundName = res1.name ? res1.name.split("-")[0].trim() : "SBI Blue Chip";
          newMarkets[1] = { name: `${fundName} (NAV)`, value: `₹${res1.nav}`, color: C.gold };
        }
        if (res2 && res2.value) {
          newMarkets[0] = { name: "Nifty 50 (Live)", value: res2.value.toString(), color: C.primary };
        }
        setMarketData(newMarkets);
      } catch (err) {
        console.error("Failed to fetch live markets", err);
      }
    }
    fetchLiveMarkets();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl]);

  const handleEmailShare = async () => {
    if (!email || !email.includes("@")) {
      setEmailStatus("Invalid email")
      return
    }
    setEmailStatus("Sending...")
    try {
      const res = await fetch(`${baseUrl}/api/share-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, portfolio, sip, tax_saving: taxSaving })
      })
      if (res.ok) {
        setEmailStatus("Sent successfully!")
        setTimeout(() => { setShowEmailInput(false); setEmail(""); setEmailStatus("") }, 3000)
      } else {
        setEmailStatus("Failed to send")
      }
    } catch (e) {
      setEmailStatus("Error")
    }
  }

  const handlePdfDownload = async () => {
    const element = document.getElementById("portfolio-report-content");
    if (!element) return;
    try {
      const canvas = await html2canvas(element, { scale: 2, backgroundColor: C.surface });
      const data = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "pt", "a4");
      const imgProps = pdf.getImageProperties(data);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      // Add a small header
      pdf.setFontSize(18);
      pdf.text("SiriVerse AI - Personal Wealth Plan", 40, 40);
      
      pdf.addImage(data, "PNG", 0, 70, pdfWidth, pdfHeight);
      pdf.save("SiriVerse_Wealth_Plan.pdf");
    } catch (error) {
      console.error("PDF generation failed", error);
    }
  }

  const handleBankSync = () => {
    setBankSyncStatus("syncing")
    setTimeout(() => {
      setBankSyncStatus("success")
      if (onSyncBank) onSyncBank()
    }, 2500)
  }

  const toggleTask = (id) => {
    setCompletedTasks(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const getAdjustedProjection = () => {
    if (!projection) return null
    return projection.map((d, i) => {
      if (i === 0) return d
      let factor = 1.0
      if (marketScenario === "bear") factor = 0.85
      if (marketScenario === "bull") factor = 1.25
      return { ...d, value: Math.round(d.value * Math.pow(factor, i)) }
    })
  }

  const btnStyle = { width:"100%", background:"transparent", border:`1px solid ${C.border}`, color:C.primaryLight, padding:"8px", borderRadius:6, fontSize:12, cursor:"pointer", transition:"all 0.2s" };

  return (
    <div style={{ padding:"14px 16px" }}>
      {portfolio && (
        <>
          <div id="portfolio-report-content" style={{ background: C.surface, padding: "10px", borderRadius: "8px" }}>
            <div style={{ fontSize:11, color:C.primaryLight, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase", marginBottom:10 }}>Your Portfolio</div>
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={portfolio} cx="50%" cy="50%" innerRadius={42} outerRadius={68}
                  paddingAngle={2} dataKey="value" startAngle={90} endAngle={-270}>
                  {portfolio.map((e,i) => <Cell key={i} fill={e.color}/>)}
                </Pie>
                <Tooltip content={<CustomTooltip C={C}/>}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ marginTop:8, display:"flex", flexDirection:"column", gap:4 }}>
              {portfolio.map((item,i) => (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:7, height:7, borderRadius:"50%", background:item.color }}/>
                    <span style={{ fontSize:11, color:C.muted }}>{item.name}</span>
                  </div>
                  <span style={{ fontSize:11, fontWeight:700, color:item.color }}>{item.value}%</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop:14, display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {sip > 0 && (
                <div style={{ background:C.card, borderRadius:8, padding:"10px 12px", border:`1px solid ${C.border}` }}>
                  <div style={{ fontSize:9, color:C.muted, letterSpacing:1, textTransform:"uppercase" }}>Monthly SIP</div>
                  <div style={{ fontSize:16, fontWeight:800, color:C.green, marginTop:2 }}>{fmt(sip)}</div>
                </div>
              )}
              {taxSaving > 0 && (
                <div style={{ background:C.card, borderRadius:8, padding:"10px 12px", border:`1px solid ${C.border}` }}>
                  <div style={{ fontSize:9, color:C.muted, letterSpacing:1, textTransform:"uppercase" }}>Tax Saved</div>
                  <div style={{ fontSize:16, fontWeight:800, color:C.gold, marginTop:2 }}>{fmt(taxSaving)}</div>
                </div>
              )}
            </div>

            {projection && (
              <div style={{ marginTop:20 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                  <div style={{ fontSize:11, color:C.primaryLight, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase" }}>Wealth Time Machine 🚀</div>
                  <div style={{ display:"flex", gap:4 }}>
                    {["bear", "neutral", "bull"].map(s => (
                      <button key={s} onClick={() => setMarketScenario(s)} style={{ background:marketScenario===s?C.primary:C.dim, border:"none", borderRadius:4, padding:"2px 6px", fontSize:9, color:"#fff", cursor:"pointer" }}>
                        {s === "bear" ? "🐻" : s === "bull" ? "🐂" : "⚖️"}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ background:C.card, borderRadius:8, padding:"10px 12px", border:`1px solid ${C.border}` }}>
                  <ResponsiveContainer width="100%" height={120}>
                    <AreaChart data={getAdjustedProjection()}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={marketScenario==="bear"?C.red:marketScenario==="bull"?C.green:C.blue} stopOpacity={0.8}/>
                          <stop offset="95%" stopColor={marketScenario==="bear"?C.red:marketScenario==="bull"?C.green:C.blue} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="year" stroke={C.muted} fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip C={C}/>}/>
                      <Area type="monotone" dataKey="value" stroke={marketScenario==="bear"?C.red:marketScenario==="bull"?C.green:C.blue} fillOpacity={1} fill="url(#colorValue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {actions && actions.length > 0 && (
              <div style={{ marginTop:20 }}>
                <div style={{ fontSize:11, color:C.primaryLight, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase", marginBottom:10 }}>Your Action Plan ⚡</div>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {actions.map(a => (
                    <div key={a.id} onClick={() => toggleTask(a.id)} style={{ display:"flex", gap:10, alignItems:"flex-start", background:C.card, padding:"10px", borderRadius:8, border:`1px solid ${completedTasks.includes(a.id)?C.green:C.border}`, cursor:"pointer", opacity:completedTasks.includes(a.id)?0.6:1, transition:"all 0.2s" }}>
                      <div style={{ width:16, height:16, borderRadius:4, border:`2px solid ${completedTasks.includes(a.id)?C.green:C.muted}`, background:completedTasks.includes(a.id)?C.green:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                        {completedTasks.includes(a.id) && <span style={{ color:"#fff", fontSize:10 }}>✓</span>}
                      </div>
                      <div style={{ display:"flex", flexDirection:"column" }}>
                        <div style={{ fontSize:11, color:C.text, textDecoration:completedTasks.includes(a.id)?"line-through":"none" }}>{a.task}</div>
                        <div style={{ fontSize:9, color:C.muted, marginTop:2, fontWeight:700 }}>{a.category.toUpperCase()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div style={{ marginTop:20, borderTop:`1px solid ${C.border}`, paddingTop:14, display: "flex", flexDirection: "column", gap: 8 }}>
            <button 
              onClick={handlePdfDownload}
              style={btnStyle}
              onMouseEnter={e => { e.target.style.background=C.card; e.target.style.borderColor=C.primary }}
              onMouseLeave={e => { e.target.style.background="transparent"; e.target.style.borderColor=C.border }}
            >
              📥 Download PDF Report
            </button>
            
            {!showEmailInput ? (
              <button 
                onClick={() => setShowEmailInput(true)}
                style={btnStyle}
                onMouseEnter={e => { e.target.style.background=C.card; e.target.style.borderColor=C.primary }}
                onMouseLeave={e => { e.target.style.background="transparent"; e.target.style.borderColor=C.border }}
              >
                📧 Email my Portfolio
              </button>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                <div style={{ display:"flex", gap:6 }}>
                  <input 
                    type="email" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Enter your email..."
                    style={{ flex:1, background:C.bg, border:`1px solid ${C.border}`, color:C.text, borderRadius:6, padding:"6px 10px", fontSize:12, outline:"none" }}
                  />
                  <button onClick={handleEmailShare} style={{ background:C.primary, color:"#fff", border:"none", borderRadius:6, padding:"6px 12px", fontSize:12, cursor:"pointer" }}>
                    Send
                  </button>
                </div>
                {emailStatus && <div style={{ fontSize:10, color:emailStatus.includes("Sent") ? C.green : C.red }}>{emailStatus}</div>}
              </div>
            )}
          </div>
        </>
      )}
      {!portfolio && (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <div style={{ background:C.card, borderRadius:8, border:`1px solid ${C.border}`, padding:"12px", display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ fontSize:11, color:C.primaryLight, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase" }}>Account Aggregator</div>
            <div style={{ fontSize:11, color:C.muted }}>Connect your bank for AI-powered proactive spending analysis.</div>
            {bankSyncStatus === "idle" && (
              <button onClick={handleBankSync} style={{ ...btnStyle, marginTop:4, background:C.primary, color:"#fff", border:"none" }}>
                🏦 Securely Connect Bank
              </button>
            )}
            {bankSyncStatus === "syncing" && (
              <div style={{ fontSize:11, color:C.gold, display:"flex", alignItems:"center", gap:6, marginTop:4 }}>
                <div style={{ width:10, height:10, borderRadius:"50%", border:`2px solid ${C.gold}`, borderTopColor:"transparent", animation:"spin 1s linear infinite" }}/>
                Syncing via Sahamati...
              </div>
            )}
            {bankSyncStatus === "success" && (
              <div style={{ fontSize:11, color:C.green, display:"flex", alignItems:"center", gap:6, marginTop:4 }}>
                ✅ HDFC Bank Connected
              </div>
            )}
          </div>

          <div style={{ fontSize:11, color:C.primaryLight, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase", marginBottom:4, marginTop: 10 }}>Live Market Returns</div>
          {marketData.map((item, i) => (
            <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 10px", background:C.card, borderRadius:8, border:`1px solid ${C.border}` }}>
              <span style={{ fontSize:11, color:C.muted }}>{item.name}</span>
              <span style={{ fontSize:12, fontWeight:700, color:item.color }}>{item.value}</span>
            </div>
          ))}
          <div style={{ padding:"10px", background:C.disclaimerBg, borderRadius:8, border:`1px solid ${C.disclaimerBorder}`, marginTop:4 }}>
            <div style={{ fontSize:9.5, color:C.disclaimerText, lineHeight:1.6 }}>⚠️ AI guidance only. Consult a SEBI-registered advisor at sebi.gov.in before investing.</div>
          </div>
        </div>
      )}
    </div>
  )
}
