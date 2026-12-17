import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { History, RotateCcw, Sparkles, Swords, Trash2 } from "lucide-react";
import { CHARACTERS } from "../data/charactersAndCrews";
import CharacterPortrait from "./world/CharacterPortrait";

export default function BecomePirateView({ powers = [], api }) {
  const reduced = useReducedMotion();
  const [fighter1Id, setFighter1Id] = useState("luffy");
  const [fighter2Id, setFighter2Id] = useState("zoro");
  const [f1Custom, setF1Custom] = useState([]);
  const [f2Custom, setF2Custom] = useState([]);
  const [conditions, setConditions] = useState("Standard Grand Line Duel");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const unlockedPowers = powers.filter(p => p.status === "unlocked");

  useEffect(() => {
    api("/battles")
      .then(setHistory)
      .catch(() => {});
  }, [api]);

  const f1 = CHARACTERS.find(c => c.id === fighter1Id) || CHARACTERS[0];
  const f2 = CHARACTERS.find(c => c.id === fighter2Id) || CHARACTERS[1];

  const toggleCustom = (side, powerId) => {
    const setter = side === 1 ? setF1Custom : setF2Custom;
    setter(prev => (prev.includes(powerId) ? prev.filter(id => id !== powerId) : [...prev, powerId]));
  };

  const resetToCanon = () => {
    setF1Custom([]);
    setF2Custom([]);
    setConditions("Standard Grand Line Duel");
  };

  const deleteBattle = async (e, id) => {
    e.stopPropagation();
    await api(`/battles/${id}`, { method: "DELETE" });
    setHistory(h => h.filter(item => item.id !== id));
    if (result?.id === id) setResult(null);
  };

  const startBattle = async () => {
    if (running) return;
    setRunning(true);
    setError("");
    try {
      const res = await api("/battle", {
        method: "POST",
        body: JSON.stringify({
          fighter_1: f1.name,
          fighter_2: f2.name,
          fighter_1_canon: [f1.devilFruit, ...f1.haki, f1.fightingStyle].filter(x => x && x !== "None"),
          fighter_2_canon: [f2.devilFruit, ...f2.haki, f2.fightingStyle].filter(x => x && x !== "None"),
          fighter_1_custom: f1Custom,
          fighter_2_custom: f2Custom,
          conditions,
        }),
      });
      setResult(res);
      const updated = await api("/battles");
      setHistory(updated);
    } catch (err) {
      setError(err?.message || "Battle simulation failed. Ensure Ollama is running.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <main className="content-page parchment-page battle-arena-page">
      <div className="page-heading">
        <div>
          <small>AI-POWERED MATCHUP SIMULATOR</small>
          <h1>Become a Pirate — Who Would Win?</h1>
        </div>
        <button type="button" className="outline" onClick={resetToCanon}>
          <RotateCcw size={14} /> Reset to Canon
        </button>
      </div>

      {/* Duel Ground Arena */}
      <section className="duel-arena-stage">
        <div className="duel-pedestal left">
          <CharacterPortrait id={f1.id} size={84} />
          <strong>{f1.name}</strong>
          <span>{f1.bounty}</span>
        </div>
        <div className="duel-vs-crest" aria-hidden="true">
          <Swords size={22} />
          <span>VS</span>
        </div>
        <div className="duel-pedestal right">
          <CharacterPortrait id={f2.id} size={84} />
          <strong>{f2.name}</strong>
          <span>{f2.bounty}</span>
        </div>
      </section>

      {/* Battle Setup */}
      <section className="battle-setup-grid">
        {[
          { side: 1, fighter: f1, fighterId: fighter1Id, setFighterId: setFighter1Id, custom: f1Custom },
          { side: 2, fighter: f2, fighterId: fighter2Id, setFighterId: setFighter2Id, custom: f2Custom },
        ].map(({ side, fighter, fighterId, setFighterId, custom }) => (
          <div key={side} className="battle-fighter-card">
            <div className="battle-fighter-head">
              <small>FIGHTER {side}</small>
              <select
                value={fighterId}
                onChange={e => setFighterId(e.target.value)}
                aria-label={`Select Fighter ${side}`}
              >
                {CHARACTERS.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.epithet})
                  </option>
                ))}
              </select>
            </div>
            <h3>{fighter.name}</h3>
            <p className="df-card-sub">{fighter.role} · {fighter.bounty}</p>
            <div className="battle-canon-box">
              <small>CANON ABILITIES</small>
              <p>
                <strong>Fruit:</strong> {fighter.devilFruit}
                <br />
                <strong>Haki:</strong> {fighter.haki.join(", ")}
                <br />
                <strong>Style:</strong> {fighter.fightingStyle}
              </p>
            </div>

            <div className="battle-custom-box">
              <small>HYPOTHETICAL POWER-UPS (YOUR UNLOCKED POWERS)</small>
              {unlockedPowers.length === 0 ? (
                <p className="df-card-sub">Unlock powers via Examinations to assign custom power-ups.</p>
              ) : (
                <div className="ps-abilities-grid">
                  {unlockedPowers.map(p => {
                    const active = custom.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`ps-ability-pill ${active ? "active" : ""}`}
                        onClick={() => toggleCustom(side, p.id)}
                      >
                        <Sparkles size={11} /> {p.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
      </section>

      <div className="battle-controls-bar">
        <input
          type="text"
          value={conditions}
          onChange={e => setConditions(e.target.value)}
          placeholder="Battle conditions (e.g. Onigashima Rooftop, Full Moon...)"
          aria-label="Battle conditions"
        />
        <motion.button
          type="button"
          className="primary"
          disabled={running}
          onClick={startBattle}
          whileTap={reduced ? undefined : { scale: 0.97 }}
        >
          <Swords size={16} />
          <span>{running ? "Analyzing Matchup..." : "Start Battle"}</span>
        </motion.button>
      </div>

      {error && <p className="df-equip-error">{error}</p>}

      {result && (
        <motion.section
          className="df-detail-panel battle-result-panel"
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="df-detail-body">
            <div className="df-detail-badges">
              <span className="df-badge awakened">
                {result.fighter_1} vs {result.fighter_2}
              </span>
              <span className="df-badge">{result.conditions}</span>
            </div>
            <h2>Battle Analysis</h2>
            <pre className="battle-narrative-text">{result.result_text}</pre>
          </div>
        </motion.section>
      )}

      {history.length > 0 && (
        <section className="battle-history-section">
          <h3><History size={15} /> Saved Battle History ({history.length})</h3>
          <div className="haki-scroll-grid">
            {history.map(item => (
              <article
                key={item.id}
                className="haki-scroll-card"
                onClick={() => setResult(item)}
              >
                <div className="haki-scroll-meta">
                  <span className="df-plate-mini">{item.conditions}</span>
                  <h3>{item.fighter_1} vs {item.fighter_2}</h3>
                  <span className="df-card-sub">Click to reopen analysis</span>
                </div>
                <button
                  type="button"
                  className="outline"
                  onClick={e => deleteBattle(e, item.id)}
                  title="Delete battle record"
                  aria-label="Delete battle record"
                >
                  <Trash2 size={13} />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
