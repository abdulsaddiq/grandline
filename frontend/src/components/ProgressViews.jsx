import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, ChevronRight, Crown, UserRound } from "lucide-react";
import { CompassRose, DevilFruitIllustration, HakiIllustration } from "../assets/illustrations";

export function InventoryPage({ powers, setPowers, onPowerAwaken, onOpenExam, api }) {
  const [profile, setProfile] = useState(null);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api("/profile").then(setProfile).catch(() => {});
    api("/adventure").then(data => setEvents(data.slice(0, 4))).catch(() => {});
  }, [api, powers]);

  const seal = async power => {
    if (!window.confirm(`Seal ${power.name}? It will remain recorded and can be recovered by examination.`)) return;
    await api(`/powers/${power.id}/seal`, { method: "POST" });
    setPowers(await api("/powers"));
  };

  const equip = async power => {
    await api("/powers/equip", { method: "POST", body: JSON.stringify({ power_id: power.id, equip: true }) });
    setPowers(await api("/powers"));
    if (onPowerAwaken) onPowerAwaken(power);
  };

  return (
    <main className="content-page treasure-page">
      <div className="page-heading">
        <div>
          <small>CAPTAIN&apos;S VAULT &amp; BOUNTY BOARD</small>
          <h1>Treasure Inventory</h1>
        </div>
      </div>

      <section className="bounty-board">
        <div className="bounty-pin">
          <small>CURRENT BOUNTY</small>
          <strong>฿ {Number(profile?.bounty || 0).toLocaleString()}</strong>
          <span>{profile?.title || "Rookie Navigator"}</span>
        </div>
        <div className="bounty-pin">
          <small>RECENT NOTICES</small>
          {events.length === 0 ? (
            <p className="pin-empty">No bounty dispatches yet. Pass an examination to earn your first ฿ 500.</p>
          ) : (
            <ul className="pin-list">
              {events.map(ev => (
                <li key={ev.id}>
                  <b>{ev.title}</b> · <span>{ev.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="inventory-list">
        {powers.map(power => (
          <div className="inventory-row" key={power.id}>
            <div className="mini-orb">
              {power.type === "haki" ? <HakiIllustration id={power.id} size={28} /> : <DevilFruitIllustration id={power.id} size={30} />}
            </div>
            <div>
              <strong>{power.name}</strong>
              <small>
                {power.category} · {power.rarity}
              </small>
            </div>
            <span className={`status ${power.status}`}>{power.equipped ? "Equipped" : power.status}</span>
            {power.status === "unlocked" && (
              <button className="outline" onClick={() => seal(power)}>
                Seal
              </button>
            )}
            {power.status === "unlocked" && !power.equipped && (
              <button className="primary" onClick={() => equip(power)}>
                Equip
              </button>
            )}
            {power.status !== "unlocked" && (
              <button className="outline" onClick={() => onOpenExam(power.id)}>
                {power.status === "sealed" ? "Recover" : "Exam"}
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}

export function ExamPage({ powers, setPowers, setPage, initialPowerId, onClearInitialPower, api }) {
  const reduced = useReducedMotion();
  const [powerId, setPowerId] = useState("gomu");
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  const load = async id => {
    setPowerId(id);
    setExam(await api(`/examinations/${id}`));
    setAnswers([]);
    setResult(null);
  };

  useEffect(() => {
    if (!initialPowerId) return;
    let active = true;
    api(`/examinations/${initialPowerId}`).then(data => {
      if (!active) return;
      setPowerId(initialPowerId);
      setExam(data);
      setAnswers([]);
      setResult(null);
      onClearInitialPower();
    });
    return () => {
      active = false;
    };
  }, [initialPowerId, onClearInitialPower, api]);

  const submit = async () => {
    const data = await api("/examinations/submit", { method: "POST", body: JSON.stringify({ power_id: powerId, answers }) });
    setResult(data);
    setPowers(await api("/powers"));
  };

  return (
    <main className="content-page exam-page parchment-page">
      <div className="page-heading">
        <div>
          <small>MARINE HEADQUARTERS TRIAL</small>
          <h1>Grand Line Examinations</h1>
        </div>
        <span className="archive-seal">OFFICIAL ASSESSMENT</span>
      </div>

      {!exam ? (
        <div className="exam-grid">
          {powers.map(power => (
            <button key={power.id} className="exam-card" onClick={() => load(power.id)}>
              <span>{power.category}</span>
              <strong>{power.name}</strong>
              <small>{power.status === "locked" ? "10 questions · Pass ≥ 50%" : `Status: ${power.status}`}</small>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      ) : result ? (
        <div className="quiz-result parchment-sheet">
          <div className={result.passed ? "result-icon pass" : "result-icon"}>{result.passed ? <Crown /> : <Anchor />}</div>
          <h2>{result.passed ? "Power Awakened!" : "Trial Incomplete"}</h2>
          <p>
            {result.correct} of {result.total} questions answered accurately
          </p>
          <div className="score-ring">{Math.round(result.score)}%</div>
          <div className="result-actions">
            <button
              className="outline"
              onClick={() => {
                setExam(null);
                setResult(null);
              }}
            >
              All Examinations
            </button>
            {!result.passed && (
              <button className="primary" onClick={() => load(powerId)}>
                Retake Trial
              </button>
            )}
            {result.passed && (
              <button className="primary" onClick={() => setPage("inventory")}>
                Open Vault
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="quiz parchment-sheet">
          <div className="quiz-progress">
            <div className="quiz-top-row">
              <span>
                QUESTION {Math.min(answers.filter(a => a !== undefined).length + 1, exam.questions.length)} OF {exam.questions.length}
              </span>
              <button className="outline" onClick={() => setExam(null)}>
                Exit Trial
              </button>
            </div>
            <div>
              <i style={{ width: `${(answers.filter(a => a !== undefined).length / exam.questions.length) * 100}%` }} />
            </div>
          </div>
          {(() => {
            const currentIndex = answers.length < exam.questions.length ? answers.length : -1;
            const question = currentIndex >= 0 ? exam.questions[currentIndex] : null;
            return question ? (
              <motion.section
                key={question.id}
                className="question"
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <small>QUESTION {currentIndex + 1}</small>
                <h2>{question.question}</h2>
                <div className="options">
                  {question.options.map((option, optionIndex) => (
                    <button key={option} onClick={() => setAnswers(old => [...old, optionIndex])}>
                      <b>{String.fromCharCode(65 + optionIndex)}</b> <span>{option}</span>
                    </button>
                  ))}
                </div>
              </motion.section>
            ) : null;
          })()}
          {answers.filter(a => a !== undefined).length === exam.questions.length && (
            <button className="primary submit-exam" onClick={submit}>
              Submit Official Examination
            </button>
          )}
        </div>
      )}
    </main>
  );
}

export function ProfilePage({ powers, api }) {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/profile")
      .then(p => {
        setProfile(p);
        setDraftName(p.username || "");
        setDraftTitle(p.title || "");
      })
      .catch(() => {});
  }, [api]);

  const saveProfile = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const updated = await api("/profile", {
        method: "PATCH",
        body: JSON.stringify({ username: draftName, title: draftTitle }),
      });
      setProfile(prev => ({ ...(prev || {}), ...updated }));
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const unlockedPowers = powers.filter(p => p.status !== "locked");

  return (
    <main className="content-page wanted-page">
      <div className="page-heading">
        <div>
          <small>WORLD GOVERNMENT DISPATCH</small>
          <h1>Pirate Wanted Poster</h1>
        </div>
      </div>

      <article className="wanted-poster">
        <div className="wanted-banner">WANTED</div>
        <div className="wanted-sub">DEAD OR ALIVE</div>
        <div className="wanted-portrait">
          <UserRound size={58} strokeWidth={1.3} />
          <span className="wanted-stamp">{unlockedPowers.length > 0 ? "AWAKENED" : "ROOKIE"}</span>
        </div>
        {editing ? (
          <div className="wanted-edit-form">
            <input
              type="text"
              value={draftName}
              onChange={e => setDraftName(e.target.value)}
              placeholder="Pirate Name"
              aria-label="Pirate Name"
            />
            <input
              type="text"
              value={draftTitle}
              onChange={e => setDraftTitle(e.target.value)}
              placeholder="Epithet / Title"
              aria-label="Epithet or Title"
            />
            <div className="wanted-edit-actions">
              <button type="button" className="primary" disabled={saving} onClick={saveProfile}>
                {saving ? "Saving..." : "Save Poster"}
              </button>
              <button type="button" className="outline" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="wanted-name">{profile?.username || "Straw Voyager"}</h2>
            <p className="wanted-title">{profile?.title || "Rookie Navigator"}</p>
            <button type="button" className="outline wanted-edit-btn" onClick={() => setEditing(true)}>
              Edit Poster
            </button>
          </>
        )}
        <div className="wanted-bounty">
          <span>฿</span>
          <strong>{Number(profile?.bounty || 0).toLocaleString()}</strong>
          <small>-</small>
        </div>
        <div className="wanted-footer-stats">
          <div>
            <small>UNLOCKED POWERS</small>
            <strong>{profile?.unlocked ?? unlockedPowers.length}</strong>
          </div>
          <div>
            <small>EXAMINATIONS</small>
            <strong>{profile?.examinations ?? 0}</strong>
          </div>
        </div>
        {unlockedPowers.length > 0 && (
          <div className="wanted-powers">
            <small>KNOWN ABILITIES</small>
            <div className="wanted-chips">
              {unlockedPowers.map(p => (
                <span key={p.id}>{p.name}</span>
              ))}
            </div>
          </div>
        )}
      </article>
    </main>
  );
}

export function AdventurePage({ api }) {
  const [events, setEvents] = useState([]);
  useEffect(() => {
    api("/adventure").then(setEvents).catch(() => {});
  }, [api]);

  return (
    <main className="content-page journal-page parchment-page">
      <div className="page-heading">
        <div>
          <small>CAPTAIN&apos;S LOGBOOK</small>
          <h1>Adventure Journal</h1>
        </div>
        <span className="archive-seal">CHRONICLES</span>
      </div>

      {events.length === 0 ? (
        <div className="empty-state parchment-sheet">
          <CompassRose size={42} />
          <h2>The logbook pages are blank</h2>
          <p>Pass Marine examinations and awaken Devil Fruits to record your voyage.</p>
        </div>
      ) : (
        <div className="journal-book parchment-sheet">
          {events.map(event => (
            <div className="journal-entry" key={event.id}>
              <div className="journal-marker">
                <CompassRose size={16} />
              </div>
              <div className="journal-body">
                <div className="journal-top">
                  <small>{event.type}</small>
                  <time>{new Date(event.created_at).toLocaleString()}</time>
                </div>
                <strong>{event.title}</strong>
                <p>{event.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
