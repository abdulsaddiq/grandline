import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DevilFruitIllustration, HakiIllustration } from "../assets/illustrations";

export default function EncyclopediaView({ powers, setPowers, showType, onOpenExam, onPowerAwaken, api }) {
  const reduced = useReducedMotion();
  const isHaki = showType === "haki";
  const visible = powers.filter(p => p.type === (isHaki ? "haki" : "devil_fruit"));
  const [selectedId, setSelectedId] = useState(null);

  const selectedFruit = !isHaki
    ? visible.find(p => p.id === selectedId) || visible.find(p => p.equipped) || visible[0]
    : null;

  const equip = async power => {
    const willEquip = !power.equipped;
    await api("/powers/equip", {
      method: "POST",
      body: JSON.stringify({ power_id: power.id, equip: willEquip }),
    });
    const updated = await api("/powers");
    setPowers(updated);
    if (willEquip && onPowerAwaken) {
      onPowerAwaken(power);
    }
  };

  return (
    <main className={`content-page ${isHaki ? "haki-sanctuary" : "parchment-page"}`}>
      <div className="page-heading">
        <div>
          <small>{isHaki ? "WILLPOWER DISCIPLINE" : "ANCIENT ARCHIVES"}</small>
          <h1>{isHaki ? "Haki Training Grounds" : "Devil Fruit Encyclopedia"}</h1>
        </div>
        {!isHaki && <span className="archive-seal">GRAND LINE COMPENDIUM</span>}
      </div>

      {!isHaki && selectedFruit && (
        <motion.section
          key={selectedFruit.id}
          className={`encyclopedia-detail fruit-theme-${selectedFruit.id}`}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="encyclopedia-art">
            <DevilFruitIllustration id={selectedFruit.id} size={116} />
          </div>
          <div className="encyclopedia-info">
            <div className="encyclopedia-meta">
              <span>{selectedFruit.category}</span>
              <b>{selectedFruit.rarity}</b>
              <em className={`status-pill ${selectedFruit.status}`}>
                {selectedFruit.equipped ? "Equipped" : selectedFruit.status}
              </em>
            </div>
            <h2>{selectedFruit.name}</h2>
            <p>{selectedFruit.description}</p>
            <div className="encyclopedia-trait">
              <small>TRAIT &amp; PERSONALITY</small>
              <span>{selectedFruit.personality}</span>
            </div>
            <div className="encyclopedia-actions">
              {selectedFruit.status === "locked" ? (
                <button className="primary" onClick={() => onOpenExam(selectedFruit.id)}>
                  Take Examination
                </button>
              ) : selectedFruit.status === "sealed" ? (
                <button className="primary" onClick={() => onOpenExam(selectedFruit.id)}>
                  Recover by Exam
                </button>
              ) : (
                <button className={selectedFruit.equipped ? "outline" : "primary"} onClick={() => equip(selectedFruit)}>
                  {selectedFruit.equipped ? "Unequip Fruit" : "Equip Fruit"}
                </button>
              )}
            </div>
          </div>
        </motion.section>
      )}

      <div className={isHaki ? "haki-grid" : "encyclopedia-grid"}>
        {visible.map(power => {
          const isSelected = !isHaki && selectedFruit?.id === power.id;
          return (
            <motion.article
              key={power.id}
              className={`power-card ${isHaki ? `haki-card haki-${power.id}` : `fruit-card fruit-theme-${power.id}`} ${
                power.equipped ? "equipped" : ""
              } ${isSelected ? "selected-card" : ""}`}
              whileHover={reduced ? undefined : { y: -4 }}
              onClick={!isHaki ? () => setSelectedId(power.id) : undefined}
            >
              <div className="power-visual">
                {isHaki ? (
                  <div className={`haki-aura haki-aura-${power.id}`}>
                    <HakiIllustration id={power.id} size={76} />
                  </div>
                ) : (
                  <DevilFruitIllustration id={power.id} size={80} />
                )}
              </div>
              <div className="power-card-copy">
                <div className="power-tags">
                  <span>{power.category}</span>
                  <b>{power.rarity}</b>
                </div>
                <h2>{power.name}</h2>
                <p>{power.description}</p>
                <small>{power.personality}</small>
                <div className="card-actions" onClick={e => e.stopPropagation()}>
                  {power.status === "locked" ? (
                    <button className="outline" onClick={() => onOpenExam(power.id)}>
                      Take examination
                    </button>
                  ) : power.status === "sealed" ? (
                    <button className="outline" onClick={() => onOpenExam(power.id)}>
                      Recover by exam
                    </button>
                  ) : (
                    <button className={power.equipped ? "outline" : "primary"} onClick={() => equip(power)}>
                      {power.equipped ? "Unequip" : "Equip power"}
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </main>
  );
}
