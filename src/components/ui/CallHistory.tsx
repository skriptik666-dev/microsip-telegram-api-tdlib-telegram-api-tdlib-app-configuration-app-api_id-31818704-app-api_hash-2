"use client";

import React, { useState, useMemo } from "react";

export interface CallHistoryEntry {
  id: string;
  userName: string;
  direction: "incoming" | "outgoing" | "missed";
  timestamp: number;
  duration?: number;
}

interface CallHistoryProps {
  entries: CallHistoryEntry[];
  onCall?: (entry: CallHistoryEntry) => void;
}

function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 1) return `Вчера ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  return date.toLocaleDateString("ru", { day: "numeric", month: "short" });
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}с`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const DIR_ICON: Record<string, string> = { incoming: "↙", outgoing: "↗", missed: "↙" };
const DIR_COLOR: Record<string, string> = { incoming: "#4caf50", outgoing: "#2196f3", missed: "#f44336" };

// Feature 5: Export CSV
function exportToCsv(entries: CallHistoryEntry[]) {
  const header = "Имя,Направление,Дата,Продолжительность";
  const rows = entries.map(e => {
    const dir = e.direction === "incoming" ? "Входящий" : e.direction === "outgoing" ? "Исходящий" : "Пропущенный";
    const date = new Date(e.timestamp).toLocaleString("ru");
    const dur = e.duration ? formatDuration(e.duration) : "—";
    return `"${e.userName}","${dir}","${date}","${dur}"`;
  });
  const csv = [header, ...rows].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `call-history-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function CallHistory({ entries, onCall }: CallHistoryProps) {
  // Feature 4: search/filter
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return entries;
    const q = search.toLowerCase();
    return entries.filter(e =>
      e.userName.toLowerCase().includes(q) ||
      (e.direction === "missed" && "пропущ".startsWith(q.slice(0, 4))) ||
      (e.direction === "incoming" && "входящ".startsWith(q.slice(0, 4))) ||
      (e.direction === "outgoing" && "исходящ".startsWith(q.slice(0, 4)))
    );
  }, [entries, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Feature 4: Search bar + Feature 5: Export button */}
      <div style={{ padding: "5px 6px", borderBottom: "1px solid #333", display: "flex", gap: 4 }}>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Поиск по истории..."
          style={{
            flex: 1,
            padding: "3px 7px",
            background: "#1a1a1a",
            border: "1px solid #444",
            borderRadius: 2,
            color: "#ccc",
            fontSize: 11,
            outline: "none",
          }}
        />
        <button
          onClick={() => exportToCsv(entries)}
          title="Экспорт в CSV"
          disabled={!entries.length}
          style={{
            padding: "3px 7px",
            background: entries.length ? "#1a2a1a" : "#1a1a1a",
            border: `1px solid ${entries.length ? "#2a5a2a" : "#333"}`,
            borderRadius: 2,
            color: entries.length ? "#4caf50" : "#444",
            cursor: entries.length ? "pointer" : "not-allowed",
            fontSize: 11,
            flexShrink: 0,
          }}
        >
          ↓CSV
        </button>
      </div>

      {/* List */}
      <div style={{ overflowY: "auto", flex: 1 }}>
        {!filtered.length ? (
          <div style={{ padding: "14px 8px", textAlign: "center", color: "#666", fontSize: 11 }}>
            {search ? `Ничего не найдено для «${search}»` : "История пуста"}
          </div>
        ) : (
          filtered.map(entry => (
            <div
              key={entry.id}
              style={{ display: "flex", alignItems: "center", padding: "4px 8px", gap: 7, borderBottom: "1px solid #2a2a2a", cursor: "default" }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = "#303030"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
            >
              <span style={{ color: DIR_COLOR[entry.direction], fontSize: 13, fontWeight: "bold", flexShrink: 0, width: 14, textAlign: "center" }}>
                {DIR_ICON[entry.direction]}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: entry.direction === "missed" ? "#f44336" : "#ccc", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {entry.userName}
                </div>
                <div style={{ color: "#555", fontSize: 10, display: "flex", gap: 6 }}>
                  <span>{formatTimestamp(entry.timestamp)}</span>
                  {entry.duration !== undefined && entry.duration > 0 && <span>{formatDuration(entry.duration)}</span>}
                </div>
              </div>
              {onCall && (
                <button
                  onClick={() => onCall(entry)}
                  title={`Перезвонить ${entry.userName}`}
                  style={{ background: "linear-gradient(180deg,#4caf50,#388e3c)", border: "1px solid #2e7d32", borderRadius: 2, color: "#fff", cursor: "pointer", padding: "3px 6px", fontSize: 11, flexShrink: 0 }}
                >
                  📞
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
