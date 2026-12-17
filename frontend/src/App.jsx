import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  History,
  Map as MapIcon,
  MessageCircle,
  Package,
  PanelRightClose,
  Plus,
  Shield,
  UserRound,
} from "lucide-react";
import { CompassRose } from "./assets/illustrations";
import IntroScreen from "./components/IntroScreen";
import PowerAwakening from "./components/PowerAwakening";
import ChatView, { RightPanel } from "./components/ChatView";
import SailmapView from "./components/SailmapView";
import EncyclopediaView from "./components/EncyclopediaView";
import { AdventurePage, ExamPage, InventoryPage, ProfilePage } from "./components/ProgressViews";
import "./index.css";

const API = "http://localhost:8000/api";

async function api(path, options) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

function Sidebar({ page, setPage, collapsed, setCollapsed, onNewVoyage }) {
  const items = [
    ["chat", MessageCircle, "Ship Chat"],
    ["sailmap", MapIcon, "Sailmap"],
    ["fruits", Compass, "Devil Fruits"],
    ["haki", Shield, "Haki"],
    ["inventory", Package, "Vault & Bounty"],
    ["exams", BookOpen, "Examinations"],
    ["log", History, "Captain's Log"],
    ["profile", UserRound, "Wanted Poster"],
  ];

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-brand" onClick={() => setPage("chat")}>
        <div className="brand-symbol">
          <CompassRose size={20} />
        </div>
        {!collapsed && (
          <b>
            GRAND <span>LINE</span>
          </b>
        )}
      </div>
      <button className="new-chat" onClick={onNewVoyage} title="New Voyage">
        <Plus size={16} /> <span>New Voyage</span>
      </button>
      <nav>
        {items.map(([id, Icon, label]) => (
          <button key={id} className={page === id ? "active" : ""} onClick={() => setPage(id)} title={label}>
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <button className="collapse" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle navigation">
        {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
      </button>
    </aside>
  );
}

export default function App() {
  const reduced = useReducedMotion();
  const [entered, setEntered] = useState(() => localStorage.getItem("grand-line-entered") === "true");
  const [page, setPage] = useState("chat");
  const [collapsed, setCollapsed] = useState(false);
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
    <div className="app-shell">
      <PowerAwakening power={awakeningPower} />
      <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} onNewVoyage={startNewVoyage} />
      <motion.div
        key={page}
        className="workspace"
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
