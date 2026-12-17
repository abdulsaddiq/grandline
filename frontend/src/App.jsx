import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PanelRightClose } from "lucide-react";
import IntroScreen from "./components/IntroScreen";
import PowerAwakening from "./components/PowerAwakening";
import ChatView, { RightPanel } from "./components/ChatView";
import SailmapView from "./components/SailmapView";
import EncyclopediaView from "./components/EncyclopediaView";
import { AdventurePage, ExamPage, InventoryPage, ProfilePage } from "./components/ProgressViews";
import WorldEnvironment from "./components/world/WorldEnvironment";
import WorldNavigation from "./components/world/WorldNavigation";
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
  const [rightOpen, setRightOpen] = useState(true);
  const [powers, setPowers] = useState([]);
  const [bounty, setBounty] = useState(0);
  const [examPowerId, setExamPowerId] = useState(null);
  const [awakeningPower, setAwakeningPower] = useState(null);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatSessionKey, setChatSessionKey] = useState(0);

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

  const startNewVoyage = useCallback(() => {
    setActiveConversationId(null);
    setChatSessionKey(k => k + 1);
    setPage("chat");
  }, []);

  const selectConversation = useCallback((id) => {
    setActiveConversationId(id);
    setChatSessionKey(k => k + 1);
    setPage("chat");
  }, []);

  if (!entered) return <IntroScreen onEnter={enter} />;

  return (
    <div className="world-shell">
      <WorldEnvironment />
      <PowerAwakening power={awakeningPower} />
      <WorldNavigation page={page} setPage={setPage} bounty={bounty} onNewVoyage={startNewVoyage} />
      <main className="world-stage">
        <motion.div
          key={page}
          className="world-workspace"
          initial={reduced ? false : { opacity: 0.7 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
        {page === "chat" && (
          <ChatView
            key={chatSessionKey}
            powers={powers}
            setPage={setPage}
            api={api}
            activeConversationId={activeConversationId}
            onConversationChange={setActiveConversationId}
          />
        )}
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
            setPage={setPage}
            initialPowerId={examPowerId}
            onClearInitialPower={clearInitialPower}
            api={api}
          />
        )}
        {page === "profile" && <ProfilePage powers={powers} api={api} />}
        {page === "log" && <AdventurePage api={api} />}
        </motion.div>
      </main>
      {rightOpen && page === "chat" && (
        <RightPanel powers={powers} bounty={bounty} setRightOpen={setRightOpen} setPage={setPage} />
      )}
      {!rightOpen && page === "chat" && (
        <button className="open-panel" onClick={() => setRightOpen(true)} aria-label="Open captain's panel">
          <PanelRightClose size={17} />
        </button>
      )}
    </div>
  );
}
