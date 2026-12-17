import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, Compass, Shield } from "lucide-react";
import IntroScreen from "./components/IntroScreen";
import PowerAwakening from "./components/PowerAwakening";
import SailmapView from "./components/SailmapView";
import EncyclopediaView from "./components/EncyclopediaView";
import { AdventurePage, ExamPage, InventoryPage, ProfilePage } from "./components/ProgressViews";
import WorldEnvironment from "./components/world/WorldEnvironment";
import WorldNavigation from "./components/world/WorldNavigation";
import CharacterInteraction from "./components/world/CharacterInteraction";
import CharacterChatOverlay from "./components/world/CharacterChatOverlay";
import "./index.css";
import "./styles/world.css";

const API = "http://localhost:8000/api";

async function api(path, options) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

export default function App() {
  const reduced = useReducedMotion();
  const [entered, setEntered] = useState(() => localStorage.getItem("grand-line-entered") === "true");
  const [page, setPage] = useState("chat");
  const [chatOpen, setChatOpen] = useState(false);
  const [companionState, setCompanionState] = useState("sleeping");
  const wakeTimerRef = useRef(null);
  const [powers, setPowers] = useState([]);
  const [bounty, setBounty] = useState(0);
  const [examPowerId, setExamPowerId] = useState(null);
  const [awakeningPower, setAwakeningPower] = useState(null);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatSessionKey, setChatSessionKey] = useState(0);

  useEffect(() => {
    return () => {
      if (wakeTimerRef.current) window.clearTimeout(wakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    api("/powers").then(setPowers).catch(() => {});
    api("/profile").then(p => setBounty(p.bounty || 0)).catch(() => {});
  }, []);

  useEffect(() => {
    const equipped = powers.find(p => p.type === "devil_fruit" && p.equipped) || powers.find(p => p.equipped);
    document.documentElement.dataset.theme = equipped?.id || "default";
    api("/profile").then(p => setBounty(p.bounty || 0)).catch(() => {});
  }, [powers]);

  const openExam = useCallback(id => {
    setExamPowerId(id);
    setPage("exams");
  }, []);

  const clearInitialPower = useCallback(() => setExamPowerId(null), []);

  const handlePowerAwaken = useCallback(power => {
    setAwakeningPower(power);
    window.setTimeout(() => {
      setAwakeningPower(current => (current?.id === power.id ? null : current));
    }, 1350);
  }, []);

  const enter = () => {
    localStorage.setItem("grand-line-entered", "true");
    setEntered(true);
  };

  const wakeAndOpenChat = useCallback(() => {
    setPage("chat");
    if (chatOpen) return;
    if (wakeTimerRef.current) window.clearTimeout(wakeTimerRef.current);
    if (reduced) {
      setCompanionState("awake");
      setChatOpen(true);
      return;
    }
    setCompanionState("waking");
    wakeTimerRef.current = window.setTimeout(() => {
      setCompanionState("awake");
      setChatOpen(true);
    }, 280);
  }, [chatOpen, reduced]);

  const closeChat = useCallback(() => {
    if (wakeTimerRef.current) window.clearTimeout(wakeTimerRef.current);
    setChatOpen(false);
    setCompanionState("sleeping");
  }, []);

  const returnToWorld = useCallback(() => {
    if (wakeTimerRef.current) window.clearTimeout(wakeTimerRef.current);
    setChatOpen(false);
    setCompanionState("sleeping");
    setPage("chat");
  }, []);

  const handleNavigate = useCallback(
    (nextPage) => {
      if (nextPage === "chat") {
        wakeAndOpenChat();
        return;
      }
      if (chatOpen) {
        setChatOpen(false);
        setCompanionState("sleeping");
      }
      setPage(nextPage);
    },
    [chatOpen, wakeAndOpenChat]
  );

  const startNewVoyage = useCallback(() => {
    setActiveConversationId(null);
    setChatSessionKey(k => k + 1);
    wakeAndOpenChat();
  }, [wakeAndOpenChat]);

  const selectConversation = useCallback(
    (id) => {
      setActiveConversationId(id);
      setChatSessionKey(k => k + 1);
      wakeAndOpenChat();
    },
    [wakeAndOpenChat]
  );

  if (!entered) return <IntroScreen onEnter={enter} />;

  const equippedFruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const equippedHaki = powers.find(p => p.type === "haki" && p.equipped);

  return (
    <div className="world-shell">
      <WorldEnvironment />
      <PowerAwakening power={awakeningPower} />
      <WorldNavigation
        page={page}
        setPage={handleNavigate}
        onReturnHome={returnToWorld}
        bounty={bounty}
        onNewVoyage={startNewVoyage}
      />

      <main className="world-stage">
        {page === "chat" && !chatOpen && (
          <div className="world-horizon-hud">
            <div className="hud-badge-row">
              <span className="hud-chip">
                <Compass size={14} /> {equippedFruit?.name || "No Devil Fruit"}
              </span>
              <span className="hud-chip">
                <Shield size={14} /> {equippedHaki?.name || "No Haki"}
              </span>
              <span className="hud-chip gold">
                <Anchor size={14} /> ฿{Number(bounty || 0).toLocaleString()}
              </span>
            </div>
            <p className="hud-prompt">
              The sea is calm. Click Luffy on the wooden deck to wake him and open the Den Den Mushi.
            </p>
          </div>
        )}

        {page !== "chat" && (
          <motion.div
            key={page}
            className="world-workspace"
            initial={reduced ? false : { opacity: 0.7 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            {page === "sailmap" && (
              <SailmapView
                api={api}
                activeConversationId={activeConversationId}
                onSelectConversation={selectConversation}
                onNewVoyage={startNewVoyage}
              />
            )}
            {page === "fruits" && (
              <EncyclopediaView
                powers={powers}
                setPowers={setPowers}
                showType="fruits"
                onOpenExam={openExam}
                onPowerAwaken={handlePowerAwaken}
                api={api}
              />
            )}
            {page === "haki" && (
              <EncyclopediaView
                powers={powers}
                setPowers={setPowers}
                showType="haki"
                onOpenExam={openExam}
                onPowerAwaken={handlePowerAwaken}
                api={api}
              />
            )}
            {page === "inventory" && (
              <InventoryPage
                powers={powers}
                setPowers={setPowers}
                onPowerAwaken={handlePowerAwaken}
                onOpenExam={openExam}
                api={api}
              />
            )}
            {page === "exams" && (
              <ExamPage
                powers={powers}
                setPowers={setPowers}
                setPage={handleNavigate}
                initialPowerId={examPowerId}
                onClearInitialPower={clearInitialPower}
                api={api}
              />
            )}
            {page === "profile" && <ProfilePage powers={powers} api={api} />}
            {page === "log" && <AdventurePage api={api} />}
          </motion.div>
        )}
      </main>

      <CharacterInteraction
        state={companionState}
        onWake={wakeAndOpenChat}
        hidden={chatOpen || page !== "chat"}
      />

      <CharacterChatOverlay
        open={chatOpen && page === "chat"}
        onClose={closeChat}
        onNewVoyage={startNewVoyage}
        powers={powers}
        setPage={handleNavigate}
        api={api}
        activeConversationId={activeConversationId}
        onConversationChange={setActiveConversationId}
        chatSessionKey={chatSessionKey}
      />
    </div>
  );
}
