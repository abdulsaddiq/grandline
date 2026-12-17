import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BookOpen, Compass, Map as MapIcon, Package, UserRound, Volume2, VolumeX } from "lucide-react";

/**
 * Stage 5 — Interactive Physical World Objects on the Thousand Sunny deck.
 * Clicking any object navigates to its corresponding real backend-backed view.
 */
export default function WorldObjects({ onNavigate, bounty = 0, hidden = false }) {
  const reduced = useReducedMotion();
  const [soundOn, setSoundOn] = useState(false);

  if (hidden) return null;

  return (
    <div className="world-deck-objects" aria-label="Interactive Ship Objects">
      {/* Interactive Treasure Chest -> Inventory */}
      <motion.button
        type="button"
        className="deck-object-btn obj-chest"
        onClick={() => onNavigate("inventory")}
        whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        title="Open Treasure Chest (Inventory)"
      >
        <Package size={20} />
        <span>Treasure Chest</span>
      </motion.button>

      {/* Interactive Wanted Poster -> Profile */}
      <motion.button
        type="button"
        className="deck-object-btn obj-poster"
        onClick={() => onNavigate("profile")}
        whileHover={reduced ? undefined : { y: -4, rotate: -2 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        title="Inspect Wanted Poster (Profile)"
      >
        <UserRound size={20} />
        <span>Wanted · ฿{Number(bounty || 0).toLocaleString()}</span>
      </motion.button>

      {/* Interactive Captain's Logbook -> Captain's Log */}
      <motion.button
        type="button"
        className="deck-object-btn obj-logbook"
        onClick={() => onNavigate("log")}
        whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        title="Open Captain's Logbook"
      >
        <BookOpen size={20} />
        <span>Captain's Log</span>
      </motion.button>

      {/* Interactive Sailmap Scroll -> Sailmap */}
      <motion.button
        type="button"
        className="deck-object-btn obj-sailmap"
        onClick={() => onNavigate("sailmap")}
        whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        title="Unroll Sailmap (Voyages)"
      >
        <MapIcon size={20} />
        <span>Sailmap</span>
      </motion.button>

      {/* Marine Intelligence / Examination Desk -> Exams */}
      <motion.button
        type="button"
        className="deck-object-btn obj-exams"
        onClick={() => onNavigate("exams")}
        whileHover={reduced ? undefined : { y: -4, scale: 1.04 }}
        whileTap={reduced ? undefined : { scale: 0.96 }}
        title="Marine Intelligence & Trials"
      >
        <Compass size={20} />
        <span>Trials Desk</span>
      </motion.button>

      {/* Ambient Sound Setting (OFF by default) */}
      <button
        type="button"
        className={`deck-object-btn obj-sound ${soundOn ? "active" : ""}`}
        onClick={() => setSoundOn(s => !s)}
        aria-pressed={soundOn}
        title={soundOn ? "Mute Ambient Sea Sound" : "Enable Ambient Sea Sound (Off by default)"}
      >
        {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        <span>{soundOn ? "Sea Audio: On" : "Sea Audio: Off"}</span>
      </button>
    </div>
  );
}
