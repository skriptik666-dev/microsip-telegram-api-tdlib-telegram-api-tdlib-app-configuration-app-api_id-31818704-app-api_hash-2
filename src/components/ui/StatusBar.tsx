"use client";

import React from "react";

interface StatusBarProps {
  isAuthenticated: boolean;
  displayName?: string;
  phoneNumber?: string;
  callState: string;
}

export default function StatusBar({ isAuthenticated, displayName, phoneNumber, callState }: StatusBarProps) {
  const getStatusColor = () => {
    if (!isAuthenticated) return "#f44336";
    if (callState === "in_call") return "#ff9800";
    if (callState === "dialing" || callState === "ringing") return "#ffc107";
    return "#4caf50";
  };

  const getStatusText = () => {
    if (!isAuthenticated) return "Offline";
    if (callState === "in_call") return "In Call";
    if (callState === "dialing") return "Dialing...";
    if (callState === "ringing") return "Ringing...";
    return "Online";
  };

  return (
    <div
      style={{
        background: "#1a1a2e",
        borderBottom: "1px solid #2a2a4a",
        padding: "4px 8px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        fontSize: 11,
        minHeight: 22,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 0 }}>
        {/* Status dot */}
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: getStatusColor(),
            flexShrink: 0,
            boxShadow: `0 0 4px ${getStatusColor()}88`,
          }}
        />
        <span style={{ color: "#aaa", flexShrink: 0 }}>{getStatusText()}</span>
        {isAuthenticated && displayName && (
          <>
            <span style={{ color: "#555" }}>|</span>
            <span
              style={{
                color: "#ccc",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {displayName}
            </span>
          </>
        )}
      </div>
      {isAuthenticated && phoneNumber && (
        <span style={{ color: "#666", flexShrink: 0, fontSize: 10 }}>{phoneNumber}</span>
      )}
    </div>
  );
}
