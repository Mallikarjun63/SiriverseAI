# Siriverse AI — Project Architecture & Technology Report

This document outlines the architecture, technology stack, and recent modifications made to the Siriverse AI application. It is designed to be easily read by stakeholders or parsed by other LLMs for further context.

## 1. Project Overview
Siriverse AI is a full-stack, AI-driven financial advisory platform designed for Indian retail investors. It provides personalized portfolio recommendations, tax-saving strategies, and investment guidance through a conversational interface, keeping SEBI guidelines in mind.

## 2. Technology Stack

### Frontend Stack (User Interface)
*   **Framework:** React 18
*   **Build Tool:** Vite (For lightning-fast local development and optimized production builds)
*   **Data Visualization:** Recharts (Used to render dynamic Pie charts for portfolio allocation)
*   **Styling:** Vanilla CSS-in-JS (Used dynamic theme objects for instant Light/Dark mode toggling)

### Backend Stack (API & Data)
*   **Framework:** FastAPI (Python) — chosen for its high performance, async support, and automatic API documentation.
*   **Server:** Uvicorn (ASGI web server)
*   **Database Integration:** MongoDB Atlas (via `motor` async driver)
*   **Caching & State:** Redis (for session management)
*   **Financial Data:** `nsetools` (NSE India stock/index data retrieval)

### AI & LLM Engine
*   **Original Implementation:** Anthropic API (Claude 3.5 Sonnet) and LangChain (Python backend).
*   **Current Active Implementation:** **Groq API** 
    *   **Model:** `llama-3.3-70b-versatile` (Meta's Llama 3.3 70B model)
    *   **Reasoning:** Groq leverages LPU (Language Processing Unit) architecture, providing ultra-low latency and incredibly fast token generation speeds, which is ideal for real-time conversational bots.

## 3. Key Features & Workflows
*   **Dynamic Theming & Localization:** Built-in support for Light/Dark modes and multiple languages (English, Hindi, Kannada, Tamil, Telugu, Marathi, Bengali, Hinglish).
*   **Real-time AI Inference:** The React frontend makes asynchronous REST calls directly to the AI provider, parsing the AI's markdown response in real-time.
*   **Structured Data Parsing:** The bot is heavily prompted to append a strictly formatted JSON block (\`\`\`portfolio_json ... \`\`\`) at the end of financial recommendations. The React application intercepts this JSON to dynamically render a visual pie chart and score rings.
*   **Graceful Degradation:** The UI displays a fallback live-market returns board if the AI hasn't generated a portfolio yet.

## 4. Summary of Recent Development Work
During the latest session, several critical fixes and pivots were executed to get the application running perfectly:

1.  **Backend Dependency Resolution:** Fixed version conflicts in `requirements.txt` between `langchain`, `langchain-anthropic`, and `langchain-core` by allowing the package manager (pip) to dynamically resolve the latest compatible versions.
2.  **Server Initialization:** Set up a clean Python virtual environment (`.venv`) and successfully launched the FastAPI backend via Uvicorn.
3.  **Frontend Error Handling Overhaul:** The frontend was previously masking API failures with a generic *"Something went wrong"* message. The error handling was rewritten to intercept and display the exact HTTP/JSON errors from the AI provider, dramatically improving debuggability.
4.  **Provider Pivot (Anthropic -> Groq):** 
    *   Due to API key validity/cost issues with Anthropic, the application was rewritten to use the **Groq API** (an OpenAI-compatible endpoint).
    *   The model was initially set to `llama-3.1-70b-versatile`, but upon discovering Groq had recently decommissioned that version, the code was immediately hot-fixed to use the latest supported `llama-3.3-70b-versatile` model.
    *   Environment variables were migrated from `VITE_ANTHROPIC_API_KEY` to `VITE_GROQ_API_KEY`.

---
*Generated for the Project Lead / Technical Review.*
