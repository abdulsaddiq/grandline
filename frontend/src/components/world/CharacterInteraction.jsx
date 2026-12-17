import { motion, useReducedMotion } from "framer-motion";
import { WORLD_ASSETS } from "../../assets/worldAssets";

/**
 * CharacterInteraction places the sleeping companion on the bottom-right
 * wooden deck/beach area. Clicking wakes the companion and opens the
 * Den Den Mushi communication overlay.
 */
export default function CharacterInteraction({
  state = "sleeping", // "sleeping" | "waking" | "awake"
  companionId = "luffy",
  onWake,
  hidden = false,
}) {
  const reduced = useReducedMotion();
  const meta =
    WORLD_ASSETS.characters.companions[companionId] ||
    WORLD_ASSETS.characters.companions.luffy;

  if (hidden) return null;

  const isSleeping = state === "sleeping";
  const isWaking = state === "waking";

  return (
    <div className="companion-anchor">
      <motion.button
        type="button"
        className={`companion-trigger state-${state}`}
        onClick={onWake}
        aria-label={isSleeping ? meta.sleepPrompt : "Open Den Den Mushi chat"}
        whileHover={reduced ? undefined : { scale: 1.03 }}
        whileTap={reduced ? undefined : { scale: 0.97 }}
        animate={
          reduced
            ? undefined
            : isWaking
            ? { y: [0, -10, 0], rotate: [0, -2, 2, 0] }
            : undefined
        }
        transition={{ duration: 0.45 }}
      >
        {/* Contextual parchment tooltip */}
        <span className="companion-hint" aria-hidden="true">
          {isSleeping ? meta.sleepPrompt : meta.awakeLabel}
        </span>

        {/* Floating Zzz while sleeping */}
        {isSleeping && (
          <div className="companion-zzz" aria-hidden="true">
            <span className="zzz-1">Z</span>
            <span className="zzz-2">z</span>
            <span className="zzz-3">z</span>
          </div>
        )}

        {/* Original illustrated straw-hatted pirate companion resting by a deck barrel */}
        <svg
          viewBox="0 0 210 175"
          className="companion-svg"
          role="img"
          aria-label={`${meta.name} ${isSleeping ? "sleeping on the deck" : "awake"}`}
        >
          {/* Wooden deck barrel */}
          <g transform="translate(132, 74)">
            <ellipse cx="30" cy="78" rx="28" ry="8" fill="rgba(26,14,6,0.35)" />
            <rect x="6" y="14" width="48" height="62" rx="10" fill="#704422" stroke="#3f230e" strokeWidth="2.5" />
            <path d="M8 28 Q30 33 52 28" fill="none" stroke="#4d4945" strokeWidth="4" />
            <path d="M8 60 Q30 65 52 60" fill="none" stroke="#4d4945" strokeWidth="4" />
            <ellipse cx="30" cy="14" rx="24" ry="6" fill="#8b5930" stroke="#3f230e" strokeWidth="2" />
          </g>

          {/* Shadow on deck */}
          <ellipse cx="88" cy="154" rx="64" ry="11" fill="rgba(26,14,6,0.32)" />

          {/* Companion body */}
          <g className={isSleeping ? "companion-breathing" : "companion-alert"}>
            {/* Legs / Blue shorts & sandals */}
            <path d="M68 124 L42 146 L54 152 L82 134 Z" fill="#2d4c7c" stroke="#1b2d4a" strokeWidth="2" />
            <path d="M90 124 L112 146 L124 142 L106 122 Z" fill="#2d4c7c" stroke="#1b2d4a" strokeWidth="2" />
            <ellipse cx="38" cy="149" rx="10" ry="5" fill="#c99b5e" stroke="#5c3a1a" strokeWidth="1.5" />
            <ellipse cx="122" cy="146" rx="10" ry="5" fill="#c99b5e" stroke="#5c3a1a" strokeWidth="1.5" />

            {/* Red vest torso */}
            <path
              d="M66 84 Q92 78 114 90 L110 128 Q88 134 68 126 Z"
              fill="#c9362b"
              stroke="#6b1a14"
              strokeWidth="2.2"
            />
            {/* Yellow sash */}
            <path d="M69 118 Q90 124 109 119 L109 127 Q88 132 69 125 Z" fill="#e5b942" />

            {/* Arms */}
            {isSleeping ? (
              <path
                d="M70 92 Q54 104 66 116"
                fill="none"
                stroke="#f2c49b"
                strokeWidth="10"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M68 92 Q48 76 54 62"
                fill="none"
                stroke="#f2c49b"
                strokeWidth="10"
                strokeLinecap="round"
              />
            )}

            {/* Head */}
            <circle cx="88" cy="68" r="21" fill="#f2c49b" stroke="#6e462a" strokeWidth="2" />
            {/* Dark hair tufts */}
            <path d="M67 66 Q65 50 82 47 Q96 44 108 55 Q104 64 98 62 Q84 58 67 66 Z" fill="#1e1b18" />

            {/* Eyes & Expression */}
            {isSleeping ? (
              <>
                <path d="M77 68 Q81 71 85 68" fill="none" stroke="#2b1d12" strokeWidth="2" strokeLinecap="round" />
                <path d="M91 68 Q95 71 99 68" fill="none" stroke="#2b1d12" strokeWidth="2" strokeLinecap="round" />
                <circle cx="89" cy="77" r="2.5" fill="#7a3228" />
              </>
            ) : (
              <>
                <circle cx="81" cy="67" r="2.6" fill="#1e1b18" />
                <circle cx="95" cy="67" r="2.6" fill="#1e1b18" />
                <path d="M78 76 Q88 84 99 75" fill="#fff8ef" stroke="#2b1d12" strokeWidth="2" />
              </>
            )}

            {/* Iconic Straw Hat */}
            <g transform={isSleeping ? "translate(2, 4) rotate(-8 88 52)" : "translate(0, -4) rotate(-4 88 52)"}>
              <ellipse cx="88" cy="52" rx="34" ry="9" fill="#e6be53" stroke="#8b661d" strokeWidth="2" />
              <path d="M68 50 Q88 26 108 50 Z" fill="#edd06b" stroke="#8b661d" strokeWidth="2" />
              <path d="M69 47 Q88 51 107 47" fill="none" stroke="#c9362b" strokeWidth="4.5" />
            </g>
          </g>
        </svg>
      </motion.button>
    </div>
  );
}
