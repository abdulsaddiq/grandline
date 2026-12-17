import { useState } from "react";
import {
  Anchor,
  BookOpen,
  Compass,
  History,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Package,
  Plus,
  Shield,
  UserRound,
  X,
} from "lucide-react";
import { CompassRose } from "../../assets/illustrations";

const NAV_ITEMS = [
  { id: "chat", Icon: MessageCircle, label: "Den Den Mushi", subtitle: "Ship Chat" },
  { id: "sailmap", Icon: MapIcon, label: "Sailmap", subtitle: "Voyages" },
  { id: "fruits", Icon: Compass, label: "Devil Fruits", subtitle: "Encyclopedia" },
  { id: "haki", Icon: Shield, label: "Haki", subtitle: "Willpower" },
  { id: "inventory", Icon: Package, label: "Treasure Chest", subtitle: "Inventory" },
  { id: "exams", Icon: BookOpen, label: "Examinations", subtitle: "Trials" },
  { id: "log", Icon: History, label: "Captain's Log", subtitle: "Journal" },
  { id: "profile", Icon: UserRound, label: "Wanted Poster", subtitle: "Bounty" },
];

export default function WorldNavigation({ page, setPage, onReturnHome, bounty, onNewVoyage }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id) => {
    setPage(id);
    setMobileOpen(false);
  };

  const handleBrand = () => {
    if (onReturnHome) onReturnHome();
    else setPage("chat");
    setMobileOpen(false);
  };

  return (
    <>
      {/* Desktop & Tablet Wooden Navigation Board */}
      <aside className="world-nav-board" aria-label="World Navigation">
        <div className="world-brand-plaque" onClick={handleBrand} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && handleBrand()}>
          <div className="brass-compass-badge">
            <CompassRose size={22} />
          </div>
          <div className="brand-text">
            <span className="brand-title">GRAND LINE</span>
            <span className="brand-sub">Living Sea</span>
          </div>
        </div>

        <button className="parchment-voyage-btn" onClick={() => { onNewVoyage(); setMobileOpen(false); }}>
          <Plus size={16} />
          <span>New Voyage</span>
        </button>

        <nav className="world-nav-list">
          {NAV_ITEMS.map(({ id, Icon, label, subtitle }) => {
            const active = page === id;
            return (
              <button
                key={id}
                className={`world-nav-plaque ${active ? "active" : ""}`}
                onClick={() => handleSelect(id)}
                title={`${label} — ${subtitle}`}
              >
                <span className="plaque-nail" aria-hidden="true" />
                <Icon size={17} className="plaque-icon" />
                <span className="plaque-copy">
                  <span className="plaque-label">{label}</span>
                  <span className="plaque-sub">{subtitle}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="world-bounty-tag">
          <Anchor size={14} />
          <span>Bounty: ฿{Number(bounty || 0).toLocaleString()}</span>
        </div>
      </aside>

      {/* Mobile Compact Wooden Top Bar + Parchment Drawer */}
      <header className="world-mobile-bar">
        <button className="mobile-brand-btn" onClick={handleBrand}>
          <CompassRose size={18} />
          <span>GRAND LINE</span>
        </button>
        <div className="mobile-bar-actions">
          <span className="mobile-bounty-pill">฿{Number(bounty || 0).toLocaleString()}</span>
          <button
            className="mobile-menu-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="world-mobile-drawer" role="dialog" aria-label="Mobile Navigation">
          <button className="parchment-voyage-btn" onClick={() => { onNewVoyage(); setMobileOpen(false); }}>
            <Plus size={16} />
            <span>New Voyage</span>
          </button>
          <div className="mobile-drawer-grid">
            {NAV_ITEMS.map(({ id, Icon, label }) => (
              <button
                key={id}
                className={`world-nav-plaque ${page === id ? "active" : ""}`}
                onClick={() => handleSelect(id)}
              >
                <Icon size={17} className="plaque-icon" />
                <span className="plaque-label">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
