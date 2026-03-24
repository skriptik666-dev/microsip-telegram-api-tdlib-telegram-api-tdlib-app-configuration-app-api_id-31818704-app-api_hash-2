"use client";

import React from "react";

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

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } else if (diffDays === 1) {
    return `Yesterday ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const DIR_ICON: Record<string, string> = {
  incoming: "↙",
  outgoing: "↗",
  missed: "↙",
};

const DIR_COLOR: Record<string, string> = {
  incoming: "#4caf50",
  outgoing: "#2196f3",
  missed: "#f44336",
};

export default function CallHistory({ entries, onCall }: CallHistoryProps) {
  if (!entries.length) {
    return (
      <div
        style={{
          padding: "16px 8px",
          textAlign: "center",
          color: "#666",
          fontSize: 12,
        }}
      >
        No recent calls
      </div>
    );
  }

  return (
    <div style={{ overflowY: "auto", maxHeight: "100%" }}>
      {entries.map((entry) => (
        <div
          key={entry.id}
          style={{
            display: "flex",
            alignItems: "center",
            padding: "4px 8px",
            gap: 7,
            borderBottom: "1px solid #2a2a2a",
            cursor: "default",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLDivElement).style.background = "#303030";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLDivElement).style.background = "transparent";
          }}
        >
          {/* Direction icon */}
          <span
            style={{
              color: DIR_COLOR[entry.direction],
              fontSize: 13,
              fontWeight: "bold",
              flexShrink: 0,
              width: 14,
              textAlign: "center",
            }}
          >
            {DIR_ICON[entry.direction]}
          </span>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                color: entry.direction === "missed" ? "#f44336" : "#ccc",
                fontSize: 12,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {entry.userName}
            </div>
            <div style={{ color: "#555", fontSize: 10, display: "flex", gap: 6 }}>
              <span>{formatTimestamp(entry.timestamp)}</span>
              {entry.duration !== undefined && entry.duration > 0 && (
                <span>{formatDuration(entry.duration)}</span>
              )}
            </div>
          </div>

          {/* Redial button */}
          {onCall && (
            <button
              onClick={() => onCall(entry)}
              title={`Call ${entry.userName}`}
              style={{
                background: "linear-gradient(180deg, #4caf50, #388e3c)",
                border: "1px solid #2e7d32",
                borderRadius: 2,
                color: "#fff",
                cursor: "pointer",
                padding: "3px 6px",
                fontSize: 11,
                flexShrink: 0,
              }}
            >
              📞
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
