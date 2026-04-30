import { useState, useRef, useEffect } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import BrainAvatar from "./components/BrainAvatar"
import ScoreRing from "./components/ScoreRing"
import PortfolioPanel from "./components/PortfolioPanel"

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

export default function SiriverseAI() {
  const [messages, setMessages] = useState([{
    role: "assistant",
    content: "Namaste! 🙏 I'm **SiriVerse AI** — your personal financial guide.\\n\\nI'll help you build a wealth plan tailored to your life — no jargon, no confusion, just clear steps.\\n\\n**What brings you here today?** Pick a goal below, or just tell me in your own words 👇"
  }])
  const [input, setInput]   = useState("")
  const [loading, setLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [portfolio, setPortfolio] = useState(null)
  const [healthScore, setHealthScore] = useState(null)
  const [sipAmount, setSipAmount]     = useState(0)
  const [taxSaving, setTaxSaving]     = useState(0)
  const [projection, setProjection]   = useState(null)
  const [actions, setActions]         = useState([])
  const [language, setLanguage] = useState("en")
  const [showGoals, setShowGoals] = useState(true)
  const [themeMode, setThemeMode] = useState("dark")
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  const C = THEMES[themeMode]
  const baseUrl = import.meta.env.VITE_API_BASE_URL || ""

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
      const res = await fetch(`${baseUrl}/api/tts`, {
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
        const audio = new Audio("data:audio/wav;base64," + base64str)
        await audio.play()
      }
    } catch (e) {
      console.error("Audio playback failed", e)
    }
  }

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Voice input is not supported in this browser. Please use Chrome/Edge.");
      return;
    }
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    // Map to BCP-47 for Web Speech API
    const langMap = { "hi": "hi-IN", "kn": "kn-IN", "ta": "ta-IN", "te": "te-IN", "mr": "mr-IN", "bn": "bn-IN", "en": "en-IN", "hl": "hi-IN" };
    recognition.lang = langMap[language] || "en-IN";
    
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setTimeout(() => send(transcript), 100);
    };
    recognition.start();
  };

  const send = async (text) => {
    const content = (text || input).trim()
    if (!content || loading) return
    setInput("")
    setShowGoals(false)
    const history = [...messages, { role:"user", content }]
    setMessages(history)
    setLoading(true)

    try {
      const res = await fetch(`${baseUrl}/api/chat`, {
        method:"POST",
        headers:{
          "Content-Type":"application/json",
        },
        body: JSON.stringify({
          messages: history,
          session_id: "default-session",
          language: language
        })
      })
      
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.detail || `API Error: ${res.status}`)
      }
      
      if (data.portfolio)    setPortfolio(data.portfolio)
      if (data.health_score) setHealthScore(data.health_score)
      if (data.sip_amount)   setSipAmount(data.sip_amount)
      if (data.tax_saving)   setTaxSaving(data.tax_saving)
      if (data.projection)   setProjection(data.projection)
      if (data.actions)      setActions(data.actions)

      const clean = data.response || "Something went wrong. Please try again."
      setMessages(prev => [...prev, { role:"assistant", content:clean }])
      
      if (isVoiceEnabled) {
        setTimeout(() => playAudio(clean, language), 300)
      }
    } catch (err) {
      setMessages(prev => [...prev, { role:"assistant", content:`Unable to connect right now. Please check your internet and try again.\\n\\nError: ${err.message}` }])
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
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                      strong: ({node, ...props}) => <strong style={{ color: C.goldLight }} {...props} />,
                      p: ({node, ...props}) => <p style={{ margin: "0 0 10px 0" }} {...props} />,
                      ul: ({node, ...props}) => <ul style={{ paddingLeft: "20px", margin: "10px 0" }} {...props} />,
                      ol: ({node, ...props}) => <ol style={{ paddingLeft: "20px", margin: "10px 0" }} {...props} />,
                      li: ({node, ...props}) => <li style={{ marginBottom: "5px" }} {...props} />
                    }}>
                      {m.content}
                    </ReactMarkdown>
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
          <div style={{ padding:"14px 18px", borderTop:`1px solid ${C.border}`, background:C.surface, display:"flex", gap:10, transition: "background 0.3s, border 0.3s", alignItems:"center" }}>
            <button 
              onClick={startListening}
              style={{
                background: isListening ? C.red : C.card,
                border: `1px solid ${isListening ? C.red : C.border}`,
                borderRadius: "50%",
                width: 44, height: 44,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, cursor: "pointer",
                color: isListening ? "#fff" : C.text, fontSize: 18,
                transition: "all 0.2s",
                boxShadow: isListening ? `0 0 15px ${C.red}80` : "none"
              }}
              title="Voice Input"
            >
              🎤
            </button>
            <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key==="Enter" && !e.shiftKey && send()}
              placeholder="Ask anything about your money, goals, or investments..."
              style={{ flex:1, background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:"11px 16px", color:C.text, fontSize:14, outline:"none", transition:"border 0.2s, background 0.3s" }}
              onFocus={e => e.target.style.borderColor=C.primary}
              onBlur={e => e.target.style.borderColor=C.border}/>
            <button onClick={() => send()} disabled={loading} style={{ background:loading?C.dim:`linear-gradient(135deg, ${C.primary}, ${C.border})`, border:"none", borderRadius:12, padding:"11px 20px", color:"#fff", fontWeight:700, cursor:loading?"not-allowed":"pointer", fontSize:16, transition:"all 0.2s", opacity:loading?0.5:1 }}>→</button>
          </div>
        </div>

        <div style={{ width:300, background:C.surface, borderLeft:`1px solid ${C.border}`, overflowY:"auto", flexShrink:0, transition: "background 0.3s, border 0.3s" }}>
          <PortfolioPanel portfolio={portfolio} sip={sipAmount} taxSaving={taxSaving} projection={projection} actions={actions} C={C} onSyncBank={() => {
            send("SYSTEM_ACTION: User has securely connected HDFC Bank via Account Aggregator. Last month: Swiggy/Zomato ₹8,500, Amazon ₹12,000, Uber ₹4,000, EMI ₹25,000, Salary Credited ₹1,10,000. Give a very brief, friendly, proactive wealth tip about their Swiggy/Amazon spending and how redirecting just half of it to an SIP could help them reach their goals faster.")
          }}/>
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
