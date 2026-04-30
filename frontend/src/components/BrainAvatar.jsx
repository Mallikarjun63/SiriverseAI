import React from "react";

export default function BrainAvatar({ size = 38, C }) {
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
