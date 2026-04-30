import { useState, useRef, useEffect } from "react"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"

const SYSTEM_PROMPT = `You are SiriVerse AI — India's most caring AI financial guide. You help everyday Indians build wealth through warm, jargon-free conversations. Think of yourself as a trusted elder sibling who knows finance deeply.

PERSONALITY: Warm, encouraging, uses simple everyday language. Never say "NAV", "alpha", "beta" — say "yearly return", "India's top 50 companies", etc. Use relatable comparisons like "That's ₹150/day — less than a vada pav and chai!"

CONVERSATION FLOW — ask 1-2 questions at a time, be conversational:
Phase 1 — Learn about them: name, age, monthly take-home (₹), monthly fixed expenses, current savings & where, top 2 financial dreams + timelines, risk comfort.
For risk ask: "If your ₹1 lakh dropped to ₹80,000 for 6 months would you: A) Withdraw B) Wait C) Invest more?"

Phase 2 — Give their personalised plan using this matrix:
Age<30 Aggressive: LargeCap 30%, MidCap 25%, SmallCap 18%, ELSS 7%, Debt 8%, Gold 7%, Liquid 3%, Intl 2%
Age<30 Moderate: LargeCap 33%, MidCap 18%, SmallCap 8%, ELSS 6%, Debt 22%, Gold 8%, Liquid 5%
Age30-40 Aggressive: LargeCap 33%, MidCap 20%, SmallCap 12%, ELSS 5%, Debt 18%, Gold 7%, Liquid 3%, Intl 2%
Age30-40 Moderate: LargeCap 28%, MidCap 15%, SmallCap 7%, ELSS 5%, Debt 33%, Gold 8%, Liquid 4%
Age40-50 Moderate: LargeCap 24%, MidCap 10%, SmallCap 4%, ELSS 7%, Debt 42%, Gold 10%, Liquid 5%
Age50+ Conservative: LargeCap 18%, MidCap 4%, Debt 57%, Gold 13%, Liquid 8%

TAX SAVING FY2024-25:
- 80C: ₹1,50,000 → ELSS (best: market returns + 3yr lock-in), PPF (7.1% guaranteed), NPS
- 80CCD(1B): Extra ₹50,000 via NPS Tier 1
- 80D: ₹25,000 health insurance premium
- Income ≤₹7L → New regime (zero tax). Income ≥₹15L with max deductions → Old regime usually better
- LTCG equity: 12.5% on gains >₹1,25,000 after 1yr (Budget 2024)
- STCG equity: 20% within 1yr

BEHAVIORAL BIAS — gently counter:
- Chasing last year's returns → recency bias, show 20yr data
- "Wait for correction" → timing fallacy, SIP beats waiting
- Holding losses → loss aversion, calculate opportunity cost
- "Everyone is buying X" → herd mentality, crowd is usually late

After collecting full profile, structure response as:
1. Warm acknowledgment by name
2. Their custom wealth plan (₹ amounts)
3. Monthly SIP breakdown
4. Tax saving specific to them
5. One behavioral insight if relevant
6. 3 specific actions for this week

CRITICAL: After ANY portfolio recommendation, append EXACTLY:
\`\`\`portfolio_json
{"portfolio":[{"name":"Large Cap","value":33,"color":"#64748B"},{"name":"Mid Cap","value":20,"color":"#D4AF37"},{"name":"Small Cap","value":12,"color":"#10B981"},{"name":"ELSS/Tax Saving","value":5,"color":"#F3E5AB"},{"name":"Debt & FD","value":18,"color":"#3B82F6"},{"name":"Gold","value":7,"color":"#EAB308"},{"name":"Liquid/Emergency","value":3,"color":"#94A3B8"},{"name":"International","value":2,"color":"#475569"}],"health_score":72,"monthly_sip":8500,"tax_saving":45000}
\`\`\`
Replace values to match your recommendation.

ALWAYS end with: "⚠️ This is AI-generated guidance. Please consult a SEBI-registered advisor before investing — find one at sebi.gov.in"`

const LANGUAGES = [
  { code: "en", label: "English" }, { code: "hi", label: "हिंदी" },
  { code: "kn", label: "ಕನ್ನಡ" }, { code: "ta", label: "தமிழ்" },
  { code: "te", label: "తెలుగు" }, { code: "mr", label: "मराठी" },
  { code: "bn", label: "বাংলা" }, { code: "hl", label: "Hinglish" },
]

const GOAL_CHIPS = [
  { icon: "🏠", label: "Buy a Home", prompt: "I want to buy my own home in the next 5-7 years" },
  { icon: "🌅", label: "Retire Early", prompt: "I want to retire comfortably at age 50-55" },
  { icon: "📚", label: "Child Education", prompt: "I'm saving for my child's higher education" },
  { icon: "💍", label: "Wedding", prompt: "I'm planning for a wedding in 2-3 years" },
  { icon: "🛡️", label: "Emergency Fund", prompt: "I have no emergency fund and want to start one" },
  { icon: "📈", label: "Grow Wealth", prompt: "I want to grow my savings faster than FD rates" },
]

const QUICK_PROMPTS = [
  "How much SIP for ₹1 crore?",
  "ELSS vs PPF — which is better?",
  "Is 40 too late to start investing?",
  "Explain NPS in simple words",
  "Old vs New tax regime?",
  "Should I repay loan or invest?",
]

const THEMES = {
  dark: {
    bg: "#000000", surface: "#0A0A0A", card: "#121212",
    border: "#222222", primary: "#64748B", primaryLight: "#94A3B8",
    gold: "#D4AF37", goldLight: "#F3E5AB", green: "#10B981",
    blue: "#3B82F6", red: "#F87171",
    text: "#E2E8F0", muted: "#A1A1AA", dim: "#3F3F46",
    disclaimerBg: "#1A0A0A", disclaimerBorder: "#4A1A1A", disclaimerText: "#B06060",
    thumb: "#27272A"
  },
  light: {
    bg: "#FAF9F6", surface: "#FFFDF9", card: "#F3EFE6",
    border: "#E8E3D9", primary: "#475569", primaryLight: "#64748B",
    gold: "#B45309", goldLight: "#D97706", green: "#059669",
    blue: "#2563EB", red: "#DC2626",
    text: "#292524", muted: "#78716C", dim: "#D6D3D1",
    disclaimerBg: "#FDFAFA", disclaimerBorder: "#F5E6E6", disclaimerText: "#991B1B",
    thumb: "#E8E3D9"
  }
}

function fmt(n) {
  if (!n) return "₹0"
  if (n >= 10000000) return `₹${(n/10000000).toFixed(1)}Cr`
  if (n >= 100000)   return `₹${(n/100000).toFixed(1)}L`
  if (n >= 1000)     return `₹${(n/1000).toFixed(0)}K`
  return `₹${n}`
}

function renderText(text, C) {
  return text.split(/(\*\*[^*]+\*\*|\n)/g).map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return <strong key={i} style={{ color: C.goldLight }}>{p.slice(2,-2)}</strong>
    if (p === "\n") return <br key={i} />
    return <span key={i}>{p}</span>
  })
}

function BrainAvatar({ size = 38, C }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      position: "relative", overflow: "hidden",
      background: "#050505",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexShrink: 0,
      border: `1px solid ${C.border}`,
      boxShadow: `0 0 10px ${C.primary}40 inset`
    }}>
      <div className="stars-bg" />
      <div className="orbit-1" />
      <div className="orbit-2" />
      <div className="orbit-3" />
      
      <svg className="core-brain" width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke={C.goldLight} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ position: "relative", zIndex: 2 }}>
        <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/>
        <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>
        <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/>
        <path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/>
        <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/>
        <path d="M3.477 10.896a4 4 0 0 1 .585-.396"/>
        <path d="M19.938 10.5a4 4 0 0 1 .585.396"/>
        <path d="M6 18a4 4 0 0 1-1.967-.516"/>
        <path d="M19.967 17.484A4 4 0 0 1 18 18"/>
      </svg>
    </div>
  )
}

function CustomTooltip({ active, payload, C }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: C.card, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 12px" }}>
      <div style={{ color: C.goldLight, fontWeight:600, fontSize:12 }}>{payload[0].name}</div>
      <div style={{ color: C.text, fontWeight:700, fontSize:14 }}>{payload[0].value}%</div>
    </div>
  )
}

function ScoreRing({ score, C }) {
  const r = 36, circ = 2 * Math.PI * r
  const pct = Math.min(score || 0, 100)
  const dash = (pct / 100) * circ
  const color = pct >= 70 ? C.green : pct >= 45 ? C.gold : C.red
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center" }}>
      <svg width={90} height={90} style={{ transform:"rotate(-90deg)" }}>
        <circle cx={45} cy={45} r={r} fill="none" stroke={C.border} strokeWidth={8}/>
        <circle cx={45} cy={45} r={r} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition:"stroke-dasharray 1s ease" }}/>
      </svg>
      <div style={{ marginTop:-66, textAlign:"center", width:90 }}>
        <div style={{ fontSize:22, fontWeight:800, color }}>{pct}</div>
        <div style={{ fontSize:9, color:C.muted, letterSpacing:1 }}>HEALTH</div>
      </div>
    </div>
  )
}

function PortfolioPanel({ portfolio, sip, taxSaving, C }) {
  const [email, setEmail] = useState("")
  const [showEmailInput, setShowEmailInput] = useState(false)
  const [emailStatus, setEmailStatus] = useState("")

  const handleEmailShare = async () => {
    if (!email || !email.includes("@")) {
      setEmailStatus("Invalid email")
      return
    }
    setEmailStatus("Sending...")
    try {
      const res = await fetch("http://localhost:8000/api/share-email", {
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

  return (
    <div style={{ padding:"14px 16px" }}>
      {portfolio && (
        <>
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
          
          <div style={{ marginTop:20, borderTop:`1px solid ${C.border}`, paddingTop:14 }}>
            {!showEmailInput ? (
              <button 
                onClick={() => setShowEmailInput(true)}
                style={{ width:"100%", background:"transparent", border:`1px solid ${C.border}`, color:C.primaryLight, padding:"8px", borderRadius:6, fontSize:12, cursor:"pointer", transition:"all 0.2s" }}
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
          <div style={{ fontSize:11, color:C.primaryLight, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase", marginBottom:4 }}>Live Market Returns</div>
          {[["Nifty 50 Index","13–15%",C.primary],["Mid Cap 150","16–20%",C.gold],["PPF (Guaranteed)","7.1%",C.blue],["Gold (SGB)","10–12%","#EAB308"]].map(([n,r,col]) => (
            <div key={n} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 10px", background:C.card, borderRadius:8, border:`1px solid ${C.border}` }}>
              <span style={{ fontSize:11, color:C.muted }}>{n}</span>
              <span style={{ fontSize:12, fontWeight:700, color:col }}>{r}</span>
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

export default function SiriverseAI() {
  const [messages, setMessages] = useState([{
    role: "assistant",
    content: "Namaste! 🙏 I'm **SiriVerse AI** — your personal financial guide.\n\nI'll help you build a wealth plan tailored to your life — no jargon, no confusion, just clear steps.\n\n**What brings you here today?** Pick a goal below, or just tell me in your own words 👇"
  }])
  const [input, setInput]   = useState("")
  const [loading, setLoading] = useState(false)
  const [portfolio, setPortfolio] = useState(null)
  const [healthScore, setHealthScore] = useState(null)
  const [sipAmount, setSipAmount]     = useState(0)
  const [taxSaving, setTaxSaving]     = useState(0)
  const [language, setLanguage] = useState("en")
  const [showGoals, setShowGoals] = useState(true)
  const [themeMode, setThemeMode] = useState("dark")
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  const C = THEMES[themeMode]

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:"smooth" }) }, [messages])

  const getSarvamLangCode = (code) => {
    const map = {
      "hi": "hi-IN", "kn": "kn-IN", "ta": "ta-IN", 
      "te": "te-IN", "mr": "mr-IN", "bn": "bn-IN",
      "en": "en-IN", "hl": "hi-IN"
    }
    return map[code] || "hi-IN"
  }

  const playAudio = async (text, lang) => {
    try {
      const bcp47 = getSarvamLangCode(lang)
      // strip markdown for speech
      const cleanText = text.replace(/\\*\\*/g, "").replace(/[#_*~]/g, "")
      const res = await fetch("http://localhost:8000/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText, language: bcp47 })
      })
      const data = await res.json()
      
      let base64str = ""
      if (data.audios && data.audios.length > 0) base64str = data.audios[0]
      else if (data.audio_base64) base64str = data.audio_base64
      else if (data.base64_audio) base64str = data.base64_audio
      else if (data.audio) base64str = data.audio
      
      if (base64str) {
        // Create an audio blob to ensure it plays well
        const audio = new Audio("data:audio/wav;base64," + base64str)
        await audio.play()
      }
    } catch (e) {
      console.error("Audio playback failed", e)
    }
  }

  const send = async (text) => {
    const content = (text || input).trim()
    if (!content || loading) return
    setInput("")
    setShowGoals(false)
    const history = [...messages, { role:"user", content }]
    setMessages(history)
    setLoading(true)

    const apiKey = import.meta.env.VITE_GROQ_API_KEY
    if (!apiKey || apiKey.includes("your_")) {
      setMessages(prev => [...prev, {
        role:"assistant",
        content:"⚙️ **One-time setup needed**\n\nTo activate your AI advisor:\n1. Open `.env` inside the `frontend/` folder\n2. Add this line: `VITE_GROQ_API_KEY=gsk_...`\n3. Get your free key at **console.groq.com**\n4. Restart the app (if running)\n\nThat's it! Your advisor will be live instantly."
      }])
      setLoading(false)
      return
    }

    try {
      const langLabel = LANGUAGES.find(l => l.code === language)?.label || "English"
      const langNote  = language !== "en" ? `\n\nUser's preferred language: ${langLabel}. Reply ONLY in that language.` : ""
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model:"llama-3.3-70b-versatile",
          max_tokens: 1600,
          messages: [
            { role: "system", content: SYSTEM_PROMPT + langNote },
            ...history.map(m => ({ role:m.role, content:m.content }))
          ]
        })
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error?.message || `API Error: ${res.status}`)
      }
      const raw  = data.choices?.[0]?.message?.content || "Something went wrong. Please try again."

      const match = raw.match(/```portfolio_json\n([\s\S]*?)```/)
      if (match) {
        try {
          const parsed = JSON.parse(match[1])
          if (parsed.portfolio)    setPortfolio(parsed.portfolio)
          if (parsed.health_score) setHealthScore(parsed.health_score)
          if (parsed.monthly_sip)  setSipAmount(parsed.monthly_sip)
          if (parsed.tax_saving)   setTaxSaving(parsed.tax_saving)
        } catch {}
      }

      const clean = raw.replace(/```portfolio_json[\s\S]*?```/g,"").trim()
      setMessages(prev => [...prev, { role:"assistant", content:clean }])
      
      if (isVoiceEnabled) {
        // play voice slightly after text appears
        setTimeout(() => playAudio(clean, language), 300)
      }
    } catch (err) {
      setMessages(prev => [...prev, { role:"assistant", content:`Unable to connect right now. Please check your internet and try again.\n\nError: ${err.message}` }])
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  return (
    <div style={{ background:C.bg, color:C.text, display:"flex", flexDirection:"column", height:"100vh", fontFamily:"Inter,system-ui,sans-serif", overflow:"hidden", transition: "background 0.3s" }}>

      {/* HEADER */}
      <div style={{ background:C.surface, borderBottom:`1px solid ${C.border}`, padding:"12px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0, transition: "background 0.3s, border 0.3s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <BrainAvatar size={38} C={C} />
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:C.text, letterSpacing:0.3 }}>SiriVerse AI</div>
            <div style={{ fontSize:11, color:C.muted }}>Your Personal Financial Guide</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          {healthScore && <ScoreRing score={healthScore} C={C}/>}
          <button 
            onClick={() => setThemeMode(prev => prev === "dark" ? "light" : "dark")} 
            style={{ background:C.card, color:C.text, border:`1px solid ${C.border}`, borderRadius:8, padding:"6px", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"background 0.2s" }}
            title="Toggle Light/Dark Mode"
          >
            {themeMode === "dark" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="4.22" x2="19.78" y2="5.64"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            )}
          </button>
          <button 
            onClick={() => setIsVoiceEnabled(prev => !prev)} 
            style={{ background:C.card, color:C.text, border:`1px solid ${C.border}`, borderRadius:8, padding:"6px", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"background 0.2s", fontSize: 16 }}
            title={isVoiceEnabled ? "Mute Voice" : "Enable Voice"}
          >
            {isVoiceEnabled ? "🔊" : "🔇"}
          </button>
          <select value={language} onChange={e => setLanguage(e.target.value)} style={{ background:C.card, color:C.text, border:`1px solid ${C.border}`, borderRadius:8, padding:"6px 10px", fontSize:12, cursor:"pointer", outline:"none" }}>
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <div style={{ fontSize:11, color:C.green, background:`${C.green}18`, padding:"4px 10px", borderRadius:20, border:`1px solid ${C.green}40` }}>● Live</div>
        </div>
      </div>

      {/* BODY */}
      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>

        {/* CHAT */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0 }}>
          <div style={{ flex:1, overflowY:"auto", padding:"20px 24px" }}>

            {messages.map((m, i) => {
              const isUser = m.role === "user"
              return (
                <div key={i} style={{ display:"flex", justifyContent:isUser?"flex-end":"flex-start", marginBottom:16, alignItems:"flex-end", gap:10 }}>
                  {!isUser && <BrainAvatar size={32} C={C} />}
                  <div style={{ maxWidth:"72%", background:isUser?`${C.primary}22`:C.card, border:`1px solid ${isUser?`${C.primary}50`:C.border}`, borderRadius:isUser?"18px 18px 4px 18px":"4px 18px 18px 18px", padding:"12px 16px", fontSize:14, lineHeight:1.7, color:C.text, whiteSpace:"pre-wrap", transition:"background 0.3s, border 0.3s, color 0.3s" }}>
                    {renderText(m.content, C)}
                  </div>
                </div>
              )
            })}

            {loading && (
              <div style={{ display:"flex", alignItems:"flex-end", gap:10, marginBottom:16 }}>
                <BrainAvatar size={32} C={C} />
                <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:"4px 18px 18px 18px", padding:"14px 18px", display:"flex", gap:5, alignItems:"center", transition:"background 0.3s, border 0.3s" }}>
                  {[0,1,2].map(j => (
                    <div key={j} style={{ width:7, height:7, borderRadius:"50%", background:C.primary, animation:`pulse 1.4s ${j*0.2}s infinite` }}/>
                  ))}
                </div>
              </div>
            )}

            {showGoals && !loading && (
              <div style={{ marginTop:4, marginBottom:8 }}>
                <div style={{ fontSize:12, color:C.muted, marginBottom:10 }}>Pick a goal to get started instantly:</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                  {GOAL_CHIPS.map(g => (
                    <button key={g.label} onClick={() => send(g.prompt)} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:20, padding:"8px 14px", color:C.text, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6, transition:"all 0.15s" }}
                      onMouseEnter={e => e.target.style.borderColor=C.primary}
                      onMouseLeave={e => e.target.style.borderColor=C.border}>
                      {g.icon} {g.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={endRef}/>
          </div>

          {/* QUICK PROMPTS */}
          <div style={{ padding:"6px 18px", borderTop:`1px solid ${C.border}`, display:"flex", gap:6, overflowX:"auto", transition: "border 0.3s" }}>
            {QUICK_PROMPTS.map(q => (
              <button key={q} onClick={() => send(q)} style={{ flexShrink:0, background:"none", border:`1px solid ${C.border}`, borderRadius:16, padding:"4px 12px", color:C.muted, fontSize:11, cursor:"pointer", whiteSpace:"nowrap", transition:"all 0.15s" }}
                onMouseEnter={e => { e.target.style.color=C.text; e.target.style.borderColor=C.primary }}
                onMouseLeave={e => { e.target.style.color=C.muted; e.target.style.borderColor=C.border }}>
                {q}
              </button>
            ))}
          </div>

          {/* INPUT */}
          <div style={{ padding:"14px 18px", borderTop:`1px solid ${C.border}`, background:C.surface, display:"flex", gap:10, transition: "background 0.3s, border 0.3s" }}>
            <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key==="Enter" && !e.shiftKey && send()}
              placeholder="Ask anything about your money, goals, or investments..."
              style={{ flex:1, background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:"11px 16px", color:C.text, fontSize:14, outline:"none", transition:"border 0.2s, background 0.3s" }}
              onFocus={e => e.target.style.borderColor=C.primary}
              onBlur={e => e.target.style.borderColor=C.border}/>
            <button onClick={() => send()} disabled={loading} style={{ background:loading?C.dim:`linear-gradient(135deg, ${C.primary}, ${C.border})`, border:"none", borderRadius:12, padding:"11px 20px", color:"#fff", fontWeight:700, cursor:loading?"not-allowed":"pointer", fontSize:16, transition:"all 0.2s", opacity:loading?0.5:1 }}>→</button>
          </div>
        </div>

        {/* SIDEBAR */}
        <div style={{ width:260, background:C.surface, borderLeft:`1px solid ${C.border}`, overflowY:"auto", flexShrink:0, transition: "background 0.3s, border 0.3s" }}>
          <PortfolioPanel portfolio={portfolio} sip={sipAmount} taxSaving={taxSaving} C={C}/>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:${C.thumb};border-radius:4px}
        *{box-sizing:border-box}
        button{font-family:inherit}
        input{font-family:inherit}
        select{font-family:inherit}
        
        @keyframes spin { 100% { transform: rotate(360deg); } }
        @keyframes spin-reverse { 100% { transform: rotate(-360deg); } }
        @keyframes pulse-brain { 0%, 100% { filter: drop-shadow(0 0 4px ${C.gold}); transform: scale(1); } 50% { filter: drop-shadow(0 0 8px ${C.gold}); transform: scale(1.05); } }
        
        .stars-bg {
          position: absolute; inset: 0;
          background-image: 
            radial-gradient(1px 1px at 20% 30%, #fff, transparent),
            radial-gradient(1px 1px at 40% 70%, #fff, transparent),
            radial-gradient(1.5px 1.5px at 60% 20%, #fff, transparent),
            radial-gradient(1px 1px at 80% 50%, #fff, transparent),
            radial-gradient(1.5px 1.5px at 10% 80%, #fff, transparent),
            radial-gradient(1px 1px at 90% 10%, #fff, transparent);
          opacity: 0.6;
          animation: spin 30s linear infinite;
        }
        .orbit-1 { position: absolute; width: 150%; height: 150%; border: 1px dashed ${C.primaryLight}60; border-radius: 50%; animation: spin 12s linear infinite; }
        .orbit-2 { position: absolute; width: 110%; height: 110%; border: 1px solid ${C.primary}40; border-radius: 50%; animation: spin-reverse 8s linear infinite; }
        .orbit-3 { position: absolute; width: 75%; height: 75%; border: 2px dotted ${C.gold}50; border-radius: 50%; animation: spin 16s linear infinite; }
        .core-brain { animation: pulse-brain 3s ease-in-out infinite; }
      `}</style>
    </div>
  )
}
