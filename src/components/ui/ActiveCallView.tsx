"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";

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
    case "callStatePending":      return direction === "outgoing" ? "Вызов..." : "Входящий звонок";
    case "callStateExchangingKeys": return "Шифрование...";
    case "callStateReady":        return "Соединён";
    case "callStateHangingUp":    return "Завершение...";
    case "callStateDiscarded":    return "Звонок завершён";
    case "callStateError":        return "Ошибка звонка";
    default:                      return state.replace("callState", "");
  }
}

// Play DTMF tone via Web Audio API
function playDtmfTone(digit: string) {
  try {
    const ctx = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const DTMF_FREQS: Record<string, [number, number]> = {
      "1": [697, 1209], "2": [697, 1336], "3": [697, 1477],
      "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
      "7": [852, 1209], "8": [852, 1336], "9": [852, 1477],
      "*": [941, 1209], "0": [941, 1336], "#": [941, 1477],
    };
    const freqs = DTMF_FREQS[digit];
    if (!freqs) return;
    const [f1, f2] = freqs;
    const gain = ctx.createGain();
    gain.gain.value = 0.15;
    gain.connect(ctx.destination);
    [f1, f2].forEach(freq => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    });
    setTimeout(() => ctx.close(), 300);
  } catch { /* Web Audio not available */ }
}

const DTMF_KEYS = ["1","2","3","4","5","6","7","8","9","*","0","#"];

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
  const [showDtmf, setShowDtmf] = useState(false);
  const [dtmfDigits, setDtmfDigits] = useState("");
  // Feature 2: mic volume level
  const [micLevel, setMicLevel] = useState(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micAnimRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const isConnected = callState === "callStateReady";
  const isIncoming = direction === "incoming" && callState === "callStatePending";
  const isEnded = callState === "callStateDiscarded" || callState === "callStateError";

  // Timer
  useEffect(() => {
    if (!isConnected || !startedAt) return;
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [isConnected, startedAt]);

  // Feature 2: Mic volume analyser
  const startMicAnalyser = useCallback(async () => {
    if (analyserRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((s, v) => s + v, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        micAnimRef.current = requestAnimationFrame(tick);
      };
      micAnimRef.current = requestAnimationFrame(tick);
    } catch { /* mic not available */ }
  }, []);

  const stopMicAnalyser = useCallback(() => {
    if (micAnimRef.current) cancelAnimationFrame(micAnimRef.current);
    micStreamRef.current?.getTracks().forEach(t => t.stop());
    micStreamRef.current = null;
    analyserRef.current = null;
  }, []);

  useEffect(() => {
    if (isConnected && !muted) {
      startMicAnalyser();
    }
    // Cleanup always stops analyser; level resets via RAF stopping
    return () => {
      stopMicAnalyser();
      setMicLevel(0);
    };
  }, [isConnected, muted, startMicAnalyser, stopMicAnalyser]);

  // Feature 1: DTMF press handler
  const handleDtmfKey = useCallback((digit: string) => {
    playDtmfTone(digit);
    setDtmfDigits(d => d + digit);
  }, []);

  const stateColor = isEnded ? "#f44336" : isConnected ? "#4caf50" : "#ffc107";

  return (
    <div
      className="animate-fade-in"
      style={{
        background: "linear-gradient(180deg, #1a2a3a 0%, #0d1520 100%)",
        border: "1px solid #2a4a6a",
        borderRadius: 4,
        margin: "4px 6px",
        padding: "10px 10px 8px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      {/* Avatar + name */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%" }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #1565c0, #0d47a1)",
            border: `2px solid ${stateColor}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
            flexShrink: 0,
            boxShadow: `0 0 8px ${stateColor}44`,
          }}
        >
          {isIncoming ? <span className="animate-ring">📞</span> : <span>{userName.charAt(0).toUpperCase()}</span>}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: "#e0e0e0", fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {userName}
          </div>
          <div style={{ color: stateColor, fontSize: 10, display: "flex", alignItems: "center", gap: 4 }}>
            {!isEnded && !isConnected && (
              <span style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", background: stateColor, animation: "pulse 1.5s ease-in-out infinite" }} />
            )}
            {getStateLabel(callState, direction)}
            {isConnected && startedAt && (
              <span style={{ fontFamily: "monospace", marginLeft: 2 }}>{formatDuration(elapsed)}</span>
            )}
          </div>
        </div>

        {/* Feature 2: Mic volume bar */}
        {isConnected && !muted && (
          <div
            title={`Mic: ${micLevel}%`}
            style={{
              width: 6,
              height: 32,
              background: "#1a2a1a",
              border: "1px solid #2a4a2a",
              borderRadius: 3,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: "100%",
                height: `${micLevel}%`,
                background: micLevel > 70 ? "#ff9800" : micLevel > 40 ? "#4caf50" : "#2e7d32",
                transition: "height 0.1s ease-out",
                borderRadius: 2,
              }}
            />
          </div>
        )}
      </div>

      {/* Controls row */}
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {/* Incoming */}
        {isIncoming && onAccept && (
          <>
            <button onClick={() => onAccept(callId)} title="Принять" style={btnStyle("#4caf50", "#2e7d32", 40)}>📞</button>
            <button onClick={() => onHangup(callId)} title="Отклонить" style={btnStyle("#f44336", "#b71c1c", 40)}>📵</button>
          </>
        )}

        {/* Active / outgoing */}
        {!isIncoming && !isEnded && (
          <>
            <button
              onClick={() => setMuted(m => !m)}
              title={muted ? "Включить микрофон" : "Отключить микрофон"}
              style={btnStyle(muted ? "#c62828" : "#383838", muted ? "#b71c1c" : "#555", 32)}
            >
              {muted ? "🔇" : "🎤"}
            </button>

            {/* Feature 1: DTMF toggle */}
            {isConnected && (
              <button
                onClick={() => setShowDtmf(d => !d)}
                title="Клавиатура (DTMF)"
                style={btnStyle(showDtmf ? "#1565c0" : "#383838", showDtmf ? "#0d47a1" : "#555", 32)}
              >
                ⌨
              </button>
            )}

            <button onClick={() => onHangup(callId)} title="Завершить" style={btnStyle("#f44336", "#b71c1c", 40)}>📵</button>

            <button
              onClick={() => setSpeakerOff(s => !s)}
              title={speakerOff ? "Включить динамик" : "Выключить динамик"}
              style={btnStyle(speakerOff ? "#c62828" : "#383838", speakerOff ? "#b71c1c" : "#555", 32)}
            >
              {speakerOff ? "🔕" : "🔊"}
            </button>
          </>
        )}

        {isEnded && (
          <span style={{ color: "#f44336", fontSize: 11 }}>
            {callState === "callStateError" ? "Ошибка звонка" : "Звонок завершён"}
          </span>
        )}
      </div>

      {/* Feature 1: DTMF keypad */}
      {showDtmf && isConnected && (
        <div style={{ width: "100%", borderTop: "1px solid #2a3a4a", paddingTop: 6 }}>
          {dtmfDigits && (
            <div style={{
              fontFamily: "monospace",
              fontSize: 13,
              color: "#4caf50",
              textAlign: "center",
              marginBottom: 4,
              letterSpacing: "0.15em",
              minHeight: 18,
            }}>
              {dtmfDigits}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 2 }}>
            {DTMF_KEYS.map(d => (
              <button
                key={d}
                onClick={() => handleDtmfKey(d)}
                style={{
                  padding: "5px 0",
                  background: "#242434",
                  border: "1px solid #3a3a4a",
                  borderRadius: 2,
                  color: "#ccc",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                }}
                onMouseDown={e => { e.currentTarget.style.background = "#1a1a2a"; }}
                onMouseUp={e => { e.currentTarget.style.background = "#242434"; }}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Helper for button styles
function btnStyle(bg: string, border: string, size: number): React.CSSProperties {
  return {
    width: size,
    height: size,
    borderRadius: "50%",
    background: bg,
    border: `1px solid ${border}`,
    color: "#fff",
    cursor: "pointer",
    fontSize: size >= 40 ? 16 : 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };
}
