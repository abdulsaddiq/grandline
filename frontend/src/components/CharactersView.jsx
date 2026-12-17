import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, Search, Shield, Sparkles, Users } from "lucide-react";
import { CHARACTERS, CREWS } from "../data/charactersAndCrews";
import CharacterPortrait from "./world/CharacterPortrait";

export default function CharactersView({ initialTab = "characters", onNavigatePower }) {
  const reduced = useReducedMotion();
  const [tab, setTab] = useState(initialTab); // "characters" | "crews"
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedCharId, setSelectedCharId] = useState("luffy");
  const [selectedCrewId, setSelectedCrewId] = useState("straw_hat");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(CHARACTERS.map(c => c.category)))],
    []
  );

  const filteredChars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHARACTERS.filter(c => {
      if (category !== "All" && c.category !== category) return false;
      if (!q) return true;
      return [c.name, c.epithet, c.category, c.role, c.devilFruit, c.fightingStyle]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [search, category]);

  const selectedChar = useMemo(
    () => filteredChars.find(c => c.id === selectedCharId) || filteredChars[0] || CHARACTERS[0],
    [filteredChars, selectedCharId]
  );

  const selectedCrew = useMemo(
    () => CREWS.find(cr => cr.id === selectedCrewId) || CREWS[0],
    [selectedCrewId]
  );

  const openCrewFromChar = crewId => {
    setSelectedCrewId(crewId);
    setTab("crews");
  };

  const openCharFromCrew = charId => {
    setSearch("");
    setCategory("All");
    setSelectedCharId(charId);
    setTab("characters");
  };

  return (
    <main className="content-page parchment-page char-encyclopedia">
      <div className="page-heading">
        <div>
          <small>GRAND LINE DOSSIERS</small>
          <h1>{tab === "characters" ? "Character Encyclopedia" : "Pirate Crews & Organizations"}</h1>
        </div>
        <div className="df-class-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "characters"}
            className={`df-class-tab ${tab === "characters" ? "active" : ""}`}
            onClick={() => setTab("characters")}
          >
            <Users size={14} /> Characters ({CHARACTERS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "crews"}
            className={`df-class-tab ${tab === "crews" ? "active" : ""}`}
            onClick={() => setTab("crews")}
          >
            <Anchor size={14} /> Crews ({CREWS.length})
          </button>
        </div>
      </div>

      {tab === "characters" ? (
        <>
          <section className="df-toolbar">
            <div className="df-search-box">
              <Search size={16} />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search character, epithet, Devil Fruit, or fighting style..."
                aria-label="Search Characters"
              />
            </div>
            <div className="df-class-tabs">
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`df-class-tab ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {selectedChar && (
            <motion.section
              key={selectedChar.id}
              className="df-detail-panel"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="df-detail-art">
                <CharacterPortrait id={selectedChar.id} size={108} />
              </div>
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge">{selectedChar.epithet}</span>
                  <span className="df-badge">{selectedChar.role}</span>
                  <span className="df-badge awakened">Bounty: {selectedChar.bounty}</span>
                  <button
                    type="button"
                    className="df-badge clickable"
                    onClick={() => openCrewFromChar(selectedChar.crewId)}
                  >
                    <Anchor size={12} /> {selectedChar.category}
                  </button>
                </div>
                <h2>{selectedChar.name}</h2>
                <p className="df-desc">{selectedChar.biography}</p>

                <div className="df-facts-grid">
                  <div>
                    <small>DEVIL FRUIT &amp; FIGHTING STYLE</small>
                    <p>
                      <strong>Devil Fruit:</strong> {selectedChar.devilFruit}
                      <br />
                      <strong>Style:</strong> {selectedChar.fightingStyle}
                      <br />
                      <strong>Weapons:</strong> {selectedChar.weapons.join(", ")}
                    </p>
                  </div>
                  <div>
                    <small>HAKI &amp; STRENGTHS</small>
                    <p>
                      <strong>Haki:</strong> {selectedChar.haki.join(", ")}
                      <br />
                      <strong>Strengths:</strong> {selectedChar.strengths.join(", ")}
                      <br />
                      <strong>Weaknesses:</strong> {selectedChar.weaknesses.join(", ")}
                    </p>
                  </div>
                </div>

                {selectedChar.powerIds.length > 0 && onNavigatePower && (
                  <div className="df-techniques-row">
                    <small>LINKED ENCYCLOPEDIA POWERS:</small>
                    {selectedChar.powerIds.map(pid => (
                      <button
                        key={pid}
                        type="button"
                        className="df-tech-chip clickable"
                        onClick={() =>
                          onNavigatePower(
                            ["observation", "armament", "conquerors", "electro", "sulong", "fishman_karate", "germa_tech", "cyborg_mods", "voice_of_all_things"].includes(pid)
                              ? "haki"
                              : "fruits"
                          )
                        }
                      >
                        <Sparkles size={11} /> {pid}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.section>
          )}

          <div className="haki-scroll-grid">
            {filteredChars.map(c => (
              <motion.article
                key={c.id}
                className={`haki-scroll-card ${selectedChar?.id === c.id ? "selected" : ""}`}
                whileHover={reduced ? undefined : { y: -3 }}
                onClick={() => setSelectedCharId(c.id)}
              >
                <CharacterPortrait id={c.id} size={52} />
                <div className="haki-scroll-meta">
                  <span className="df-plate-mini">{c.category}</span>
                  <h3>{c.name}</h3>
                  <span className="df-card-sub">{c.epithet} · {c.bounty}</span>
                </div>
              </motion.article>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="haki-scroll-grid">
            {CREWS.map(crew => (
              <motion.article
                key={crew.id}
                className={`haki-scroll-card ${selectedCrew.id === crew.id ? "selected" : ""}`}
                whileHover={reduced ? undefined : { y: -3 }}
                onClick={() => setSelectedCrewId(crew.id)}
              >
                <div className="haki-scroll-meta">
                  <span className="df-plate-mini">{crew.emblem}</span>
                  <h3>{crew.name}</h3>
                  <span className="df-card-sub">Captain: {crew.captain}</span>
                </div>
              </motion.article>
            ))}
          </div>

          {selectedCrew && (
            <motion.section
              key={selectedCrew.id}
              className="df-detail-panel"
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="df-detail-body">
                <div className="df-detail-badges">
                  <span className="df-badge">{selectedCrew.emblem}</span>
                  <span className="df-badge">Ship: {selectedCrew.ship}</span>
                  <span className="df-badge">{selectedCrew.territory}</span>
                </div>
                <h2>{selectedCrew.name}</h2>
                <p className="df-desc">{selectedCrew.history}</p>
                <div className="df-techniques-row">
                  <small>CREW MEMBERS (CLICK TO VIEW PROFILE):</small>
                  {selectedCrew.memberIds.map(mid => {
                    const member = CHARACTERS.find(c => c.id === mid);
                    if (!member) return null;
                    return (
                      <button
                        key={mid}
                        type="button"
                        className="df-tech-chip clickable"
                        onClick={() => openCharFromCrew(mid)}
                      >
                        <Shield size={11} /> {member.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.section>
          )}
        </>
      )}
    </main>
  );
}
