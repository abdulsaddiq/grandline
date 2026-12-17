import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  Compass,
  Edit3,
  List,
  Map as MapIcon,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { CompassRose } from "../assets/illustrations";

function formatRelativeTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

function getTimeGroup(iso) {
  if (!iso) return "Earlier";
  const date = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
  const startOfWeek = new Date(startOfToday.getTime() - 6 * 86400000);
  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  if (date >= startOfWeek) return "This Week";
  return "Earlier";
}

function computeIslandPositions(conversations) {
  const count = conversations.length;
  if (count === 0) return [];
  const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(count))));
  return conversations.map((conv, idx) => {
    const row = Math.floor(idx / cols);
    const col = row % 2 === 0 ? idx % cols : cols - 1 - (idx % cols);
    const xPct = cols === 1 ? 50 : 14 + (col / (cols - 1)) * 72;
    const rows = Math.ceil(count / cols);
    const yPct = rows === 1 ? 50 : 18 + (row / (rows - 1)) * 64;
    const jitterX = ((conv.id * 17) % 7) - 3;
    const jitterY = ((conv.id * 23) % 7) - 3;
    return {
      ...conv,
      x: Math.max(10, Math.min(90, xPct + jitterX)),
      y: Math.max(14, Math.min(86, yPct + jitterY)),
      isRecent: idx < 3,
    };
  });
}

export default function SailmapView({
  api,
  activeConversationId,
  onSelectConversation,
  onNewVoyage,
}) {
  const reduced = useReducedMotion();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [viewMode, setViewMode] = useState("map");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (includeArchived) params.set("include_archived", "true");
      const data = await api(`/conversations?${params.toString()}`);
      setConversations(data);
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, [api, search, includeArchived]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadConversations();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadConversations]);

  const islands = useMemo(() => computeIslandPositions(conversations), [conversations]);

  const grouped = useMemo(() => {
    const groups = { Today: [], Yesterday: [], "This Week": [], Earlier: [] };
    for (const conv of conversations) {
      groups[getTimeGroup(conv.updated_at || conv.created_at)].push(conv);
    }
    return Object.entries(groups).filter(([, items]) => items.length > 0);
  }, [conversations]);

  const handleRename = async (id) => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    await api(`/conversations/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: trimmed }),
    });
    setEditingId(null);
    loadConversations();
  };

  const handleArchiveToggle = async (conv) => {
    await api(`/conversations/${conv.id}/archive`, {
      method: "POST",
      body: JSON.stringify({ archived: !conv.is_archived }),
    });
    loadConversations();
  };

  const handleDelete = async (id) => {
    await api(`/conversations/${id}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    loadConversations();
  };

  return (
    <div className="sailmap-page">
      <header className="sailmap-header">
        <div>
          <span className="eyebrow">GRAND LINE NAVIGATION</span>
          <h1>Sailmap</h1>
          <p>Every conversation is a charted island along your voyage.</p>
        </div>
        <div className="sailmap-actions">
          <button className="btn-primary" onClick={onNewVoyage}>
            <Plus size={16} /> New Voyage
          </button>
          <div className="view-toggle" role="group" aria-label="Sailmap view mode">
            <button
              className={viewMode === "map" ? "active" : ""}
              onClick={() => setViewMode("map")}
              title="Nautical Map View"
            >
              <MapIcon size={15} /> Map
            </button>
            <button
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
              title="Searchable List View"
            >
              <List size={15} /> List
            </button>
          </div>
        </div>
      </header>

      <div className="sailmap-toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search islands by title or message content..."
            aria-label="Search conversations"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>
        <label className="archive-toggle">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
          />
          <span>Show Archived</span>
        </label>
      </div>

      {loading ? (
        <div className="sailmap-empty">Charting the Grand Line...</div>
      ) : conversations.length === 0 ? (
        <div className="sailmap-empty">
          <Compass size={34} />
          <h3>No islands charted yet</h3>
          <p>Start a new voyage to discover your first destination on the Sailmap.</p>
          <button className="btn-primary" onClick={onNewVoyage}>
            <Plus size={16} /> Start First Voyage
          </button>
        </div>
      ) : viewMode === "map" ? (
        <div className="nautical-map" role="region" aria-label="Grand Line Sailmap">
          <div className="map-compass" aria-hidden="true">
            <motion.div
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            >
              <CompassRose size={48} />
            </motion.div>
          </div>

          <svg className="map-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {islands.slice(0, -1).map((island, idx) => {
              const next = islands[idx + 1];
              return (
                <line
                  key={`${island.id}-${next.id}`}
                  x1={island.x}
                  y1={island.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="rgba(212, 175, 55, 0.45)"
                  strokeWidth="0.45"
                  strokeDasharray="1.4 1.2"
                />
              );
            })}
          </svg>

          {islands.map((island) => {
            const isActive = island.id === activeConversationId;
            return (
              <motion.div
                key={island.id}
                className={`island-node ${isActive ? "active" : ""} ${island.isRecent ? "recent" : ""} ${
                  island.is_archived ? "archived" : ""
                }`}
                style={{ left: `${island.x}%`, top: `${island.y}%` }}
                whileHover={reduced ? undefined : { scale: 1.06 }}
              >
                <button
                  className="island-marker"
                  onClick={() => onSelectConversation(island.id)}
                  title={`${island.title} (${island.message_count} messages)`}
                >
                  <span className="island-shape" />
                  <span className="island-label">{island.title}</span>
                  <span className="island-meta">
                    {island.message_count} msgs · {formatRelativeTime(island.updated_at || island.created_at)}
                  </span>
                </button>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="sailmap-list">
          {grouped.map(([groupName, items]) => (
            <section key={groupName} className="sailmap-group">
              <h4>{groupName}</h4>
              <div className="sailmap-cards">
                {items.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  return (
                    <div
                      key={conv.id}
                      className={`sailmap-card ${isActive ? "active" : ""} ${conv.is_archived ? "archived" : ""}`}
                    >
                      <div className="card-main" onClick={() => onSelectConversation(conv.id)}>
                        <div className="card-title-row">
                          <MessageSquare size={15} />
                          {editingId === conv.id ? (
                            <div className="inline-rename" onClick={(e) => e.stopPropagation()}>
                              <input
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleRename(conv.id);
                                  if (e.key === "Escape") setEditingId(null);
                                }}
                                autoFocus
                              />
                              <button onClick={() => handleRename(conv.id)}>Save</button>
                            </div>
                          ) : (
                            <strong>{conv.title}</strong>
                          )}
                          {conv.is_archived && <span className="badge-archived">Archived</span>}
                        </div>
                        {conv.preview && <p className="card-preview">{conv.preview}</p>}
                        <div className="card-meta">
                          <span>{conv.message_count} messages</span>
                          <span>{formatRelativeTime(conv.updated_at || conv.created_at)}</span>
                        </div>
                      </div>
                      <div className="card-controls">
                        <button
                          onClick={() => {
                            setEditingId(conv.id);
                            setEditTitle(conv.title);
                          }}
                          title="Rename"
                          aria-label="Rename conversation"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleArchiveToggle(conv)}
                          title={conv.is_archived ? "Restore" : "Archive"}
                          aria-label={conv.is_archived ? "Restore conversation" : "Archive conversation"}
                        >
                          {conv.is_archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                        </button>
                        {confirmDeleteId === conv.id ? (
                          <button
                            className="danger-confirm"
                            onClick={() => handleDelete(conv.id)}
                            title="Confirm Delete"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(conv.id)}
                            title="Delete"
                            aria-label="Delete conversation"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
