import React from "react";

export default function ScoreRing({ score, C }) {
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
