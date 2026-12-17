import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Plus, Radio, X } from "lucide-react";
import ChatView from "../ChatView";

function DenDenMushiCrest({ active }) {
  return (
    <svg viewBox="0 0 64 48" className={`den-den-crest ${active ? "transmitting" : ""}`} aria-hidden="true">
      {/* Snail body */}
      <path
        d="M8 38 Q18 42 52 38 Q58 36 56 31 Q48 27 38 30 L14 31 Q6 32 8 38 Z"
        fill="#d7c29e"
        stroke="#5d3c1c"
        strokeWidth="2"
      />
      {/* Spiral shell */}
      <circle cx="34" cy="22" r="14" fill="#c97b3b" stroke="#5d3c1c" strokeWidth="2.2" />
      <path
        d="M34 22 m-6 0 a 6 6 0 1 0 12 0 a 9 9 0 1 0 -18 0"
        fill="none"
        stroke="#6d3a14"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Eye stalks */}
      <line x1="15" y1="30" x2="12" y2="16" stroke="#c8ad84" strokeWidth="3" strokeLinecap="round" />
      <line x1="21" y1="30" x2="21" y2="15" stroke="#c8ad84" strokeWidth="3" strokeLinecap="round" />
      {/* Eyes */}
      <circle cx="12" cy="14" r="4" fill="#fffdf6" stroke="#3c2510" strokeWidth="1.6" />
      <circle cx="21" cy="13" r="4" fill="#fffdf6" stroke="#3c2510" strokeWidth="1.6" />
      <circle cx="12.5" cy="14" r="1.6" fill="#1e1b18" className="den-eye" />
      <circle cx="21.5" cy="13" r="1.6" fill="#1e1b18" className="den-eye" />
      {/* Brass receiver horn */}
      <path d="M44 14 L54 9 L56 17 L45 18 Z" fill="#d9a441" stroke="#6b4a13" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Floating Den Den Mushi communication station that wraps the existing ChatView
 * without replacing or duplicating any backend/chat functionality.
 */
export default function CharacterChatOverlay({
  open,
  onClose,
  onNewVoyage,
  powers,
  setPage,
  api,
  activeConversationId,
  onConversationChange,
  chatSessionKey,
}) {
  const reduced = useReducedMotion();
  const [aiLoading, setAiLoading] = useState(false);

  const fruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const haki = powers.find(p => p.type === "haki" && p.equipped);

  return (
    <motion.section
      className={`den-chat-overlay ${open ? "is-open" : "is-closed"}`}
      role="dialog"
      aria-label="Den Den Mushi Communication Station"
      aria-hidden={!open}
      initial={false}
      animate={
        open
          ? { opacity: 1, y: 0, scale: 1 }
          : reduced
          ? { opacity: 0 }
          : { opacity: 0, y: 22, scale: 0.96 }
      }
      transition={{ duration: reduced ? 0.05 : 0.22, ease: "easeOut" }}
    >
      {/* Wooden & Brass Den Den Mushi Header */}
      <header className="den-chat-header">
        <div className="den-header-left">
          <DenDenMushiCrest active={aiLoading} />
          <div className="den-header-meta">
            <div className="den-title-row">
              <strong>Den Den Mushi</strong>
              <span className={`den-status-pill ${aiLoading ? "active" : ""}`}>
                <Radio size={12} />
                {aiLoading ? "Receiving..." : "Ready"}
              </span>
            </div>
            <span className="den-power-line">
              {fruit?.name || "Unawakened"} · {haki?.name || "No Haki"}
              {activeConversationId ? ` · Voyage #${activeConversationId}` : " · New Voyage"}
            </span>
          </div>
        </div>

        <div className="den-header-actions">
          <button
            type="button"
            className="den-action-btn"
            onClick={onNewVoyage}
            title="Start New Voyage"
          >
            <Plus size={15} />
            <span>New Voyage</span>
          </button>
          <button
            type="button"
            className="den-close-btn"
            onClick={onClose}
            aria-label="Close Den Den Mushi chat"
            title="Close communication"
          >
            <X size={17} />
          </button>
        </div>
      </header>

      {/* Existing ChatView preserved in full (kept mounted so conversation state persists on close/reopen) */}
      <div className="den-chat-body">
        <ChatView
          key={chatSessionKey}
          powers={powers}
          setPage={setPage}
          api={api}
          activeConversationId={activeConversationId}
          onConversationChange={onConversationChange}
          embedded
          onLoadingChange={setAiLoading}
        />
      </div>
    </motion.section>
  );
}
