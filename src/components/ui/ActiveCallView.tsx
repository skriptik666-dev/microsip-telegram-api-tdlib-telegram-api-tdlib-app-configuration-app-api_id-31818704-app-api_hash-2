"use client";

import React, { useEffect, useState } from "react";

interface ActiveCallViewProps {
  callId: number;
  userName: string;
  direction: "incoming" | "outgoing";
  callState: string;
  startedAt?: number;
  onHangup: (callId: number) => void;
  onAccept?: (callId: number) => void;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getStateLabel(state: string, direction: "incoming" | "outgoing"): string {
  switch (state) {
    case "callStatePending":
      return direction === "outgoing" ? "Calling..." : "Incoming call";
    case "callStateExchangingKeys":
      return "Encrypting...";
    case "callStateReady":
      return "Connected";
    case "callStateHangingUp":
      return "Hanging up...";
    case "callStateDiscarded":
      return "Call ended";
    case "callStateError":
      return "Call failed";
    default:
      return state.replace("callState", "");
  }
}

export default function ActiveCallView({
  callId,
  userName,
  direction,
  callState,
  startedAt,
  onHangup,
  onAccept,
}: ActiveCallViewProps) {
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOff, setSpeakerOff] = useState(false);

  const isConnected = callState === "callStateReady";
  const isIncoming = direction === "incoming" && callState === "callStatePending";
  const isEnded = callState === "callStateDiscarded" || callState === "callStateError";

  useEffect(() => {
    if (!isConnected || !startedAt) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isConnected, startedAt]);

  const stateColor = isEnded ? "#f44336" : isConnected ? "#4caf50" : "#ffc107";

  return (
    <div
      className="animate-fade-in"
      style={{
        background: "linear-gradient(180deg, #1a2a3a 0%, #0d1520 100%)",
        border: "1px solid #2a4a6a",
        borderRadius: 4,
        margin: "4px 6px",
        padding: "12px 10px 10px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #1565c0, #0d47a1)",
          border: `2px solid ${stateColor}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 22,
          boxShadow: `0 0 12px ${stateColor}44`,
      }}
      >
        {isIncoming ? (
          <span className="animate-ring">📞</span>
        ) : (
          <span>{userName.charAt(0).toUpperCase()}</span>
        )}
      </div>

      {/* Name */}
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#e0e0e0", fontWeight: 600, fontSize: 15, marginBottom: 3 }}>
          {userName}
        </div>
        <div
          style={{
            color: stateColor,
            fontSize: 11,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          {!isEnded && !isConnected && (
            <span
              style={{
                display: "inline-block",
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: stateColor,
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            />
          )}
          {getStateLabel(callState, direction)}
          {isConnected && startedAt && (
            <span style={{ color: "#4caf50", marginLeft: 4, fontFamily: "monospace" }}>
              {formatDuration(elapsed)}
            </span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {/* Incoming: Accept + Reject */}
        {isIncoming && onAccept && (
          <>
            <button
              onClick={() => onAccept(callId)}
              title="Accept"
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "linear-gradient(180deg, #4caf50, #388e3c)",
                border: "1px solid #2e7d32",
                color: "#fff",
                cursor: "pointer",
                fontSize: 18,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              📞
            </button>
            <button
              onClick={() => onHangup(callId)}
              title="Decline"
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "linear-gradient(180deg, #f44336, #c62828)",
                border: "1px solid #b71c1c",
                color: "#fff",
                cursor: "pointer",
                fontSize: 18,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              📵
            </button>
          </>
        )}

        {/* Active / outgoing pending: mute, speaker, hangup */}
        {!isIncoming && !isEnded && (
          <>
            <button
              onClick={() => setMuted((m) => !m)}
              title={muted ? "Unmute" : "Mute"}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: muted ? "#c62828" : "#383838",
                border: `1px solid ${muted ? "#b71c1c" : "#555"}`,
                color: muted ? "#fff" : "#aaa",
                cursor: "pointer",
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {muted ? "🔇" : "🎤"}
            </button>

            <button
              onClick={() => onHangup(callId)}
              title="Hang up"
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "linear-gradient(180deg, #f44336, #c62828)",
                border: "1px solid #b71c1c",
                color: "#fff",
                cursor: "pointer",
                fontSize: 18,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              📵
            </button>

            <button
              onClick={() => setSpeakerOff((s) => !s)}
              title={speakerOff ? "Speaker on" : "Speaker off"}
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: speakerOff ? "#c62828" : "#383838",
                border: `1px solid ${speakerOff ? "#b71c1c" : "#555"}`,
                color: speakerOff ? "#fff" : "#aaa",
                cursor: "pointer",
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {speakerOff ? "🔕" : "🔊"}
            </button>
          </>
        )}

        {/* Ended state */}
        {isEnded && (
          <span style={{ color: "#f44336", fontSize: 12 }}>
            {callState === "callStateError" ? "Call failed" : "Call ended"}
          </span>
        )}
      </div>
    </div>
  );
}
