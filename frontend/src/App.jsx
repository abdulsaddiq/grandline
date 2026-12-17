import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Anchor, Compass, Shield } from "lucide-react";
import IntroScreen from "./components/IntroScreen";
import PowerAwakening from "./components/PowerAwakening";
import SailmapView from "./components/SailmapView";
import EncyclopediaView from "./components/EncyclopediaView";
import CharactersView from "./components/CharactersView";
import BecomePirateView from "./components/BecomePirateView";
import { AdventurePage, ExamPage, InventoryPage, ProfilePage } from "./components/ProgressViews";
import WorldEnvironment from "./components/world/WorldEnvironment";
import WorldNavigation from "./components/world/WorldNavigation";
import CharacterInteraction from "./components/world/CharacterInteraction";
import CharacterChatOverlay from "./components/world/CharacterChatOverlay";
import WorldObjects from "./components/world/WorldObjects";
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
  const [companionReaction, setCompanionReaction] = useState("idle");
  const animTimersRef = useRef([]);
  const chatOverlayRef = useRef(null);
  const [powers, setPowers] = useState([]);
  const [bounty, setBounty] = useState(0);
  const [examPowerId, setExamPowerId] = useState(null);
  const [awakeningPower, setAwakeningPower] = useState(null);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatSessionKey, setChatSessionKey] = useState(0);

  const clearAnimTimers = useCallback(() => {
    animTimersRef.current.forEach(id => window.clearTimeout(id));
    animTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAnimTimers();
  }, [clearAnimTimers]);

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
    if (chatOpen || companionState === "waking" || companionState === "closing") return;
    clearAnimTimers();
    if (reduced) {
      setCompanionState("holding");
      setChatOpen(true);
      return;
    }
    setCompanionState("waking");
    const openTimer = window.setTimeout(() => {
      setChatOpen(true);
    }, 180);
    const settleTimer = window.setTimeout(() => {
      setCompanionState("holding");
    }, 540);
    animTimersRef.current = [openTimer, settleTimer];
  }, [chatOpen, companionState, clearAnimTimers, reduced]);

  const closeChat = useCallback(() => {
    if (!chatOpen || companionState === "closing" || companionState === "waking") return;
    clearAnimTimers();
    if (reduced) {
      setChatOpen(false);
      setCompanionState("sleeping");
      setCompanionReaction("idle");
      return;
    }
    setCompanionState("closing");
    setChatOpen(false);
    const sleepTimer = window.setTimeout(() => {
      setCompanionState("sleeping");
      setCompanionReaction("idle");
    }, 720);
    animTimersRef.current = [sleepTimer];
  }, [chatOpen, companionState, clearAnimTimers, reduced]);

  const returnToWorld = useCallback(() => {
    clearAnimTimers();
    setChatOpen(false);
    setCompanionState("sleeping");
    setCompanionReaction("idle");
    setPage("chat");
  }, [clearAnimTimers]);

  const handleNavigate = useCallback(
    (nextPage) => {
      if (nextPage === "chat") {
        wakeAndOpenChat();
        return;
      }
      if (chatOpen || companionState !== "sleeping") {
        clearAnimTimers();
        setChatOpen(false);
        setCompanionState("sleeping");
        setCompanionReaction("idle");
      }
      setPage(nextPage);
    },
    [chatOpen, companionState, clearAnimTimers, wakeAndOpenChat]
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
            {page === "characters" && (
              <CharactersView onNavigatePower={handleNavigate} />
            )}
            {page === "battle" && (
              <BecomePirateView powers={powers} api={api} />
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

      <WorldObjects
        onNavigate={handleNavigate}
        powers={powers}
        bounty={bounty}
        hidden={chatOpen || page !== "chat"}
      />

      <CharacterInteraction
        state={companionState}
        reaction={companionReaction}
        onWake={wakeAndOpenChat}
        onClose={closeChat}
        chatRef={chatOverlayRef}
        hidden={page !== "chat"}
      />

      <CharacterChatOverlay
        open={chatOpen && page === "chat"}
        companionState={companionState}
        reaction={companionReaction}
        onReactionChange={setCompanionReaction}
        overlayRef={chatOverlayRef}
        onClose={closeChat}
        onNewVoyage={startNewVoyage}
        powers={powers}
        setPowers={setPowers}
        onOpenExam={id => {
          closeChat();
          openExam(id);
        }}
        onPowerAwaken={handlePowerAwaken}
        setPage={handleNavigate}
        api={api}
        activeConversationId={activeConversationId}
        onConversationChange={setActiveConversationId}
        chatSessionKey={chatSessionKey}
      />
    </div>
  );
}
