"use client";

import React, { useState } from "react";

interface DialPadProps {
  onDial: (number: string) => void;
  disabled?: boolean;
}

const KEYS = [
  { key: "1", sub: "" },
  { key: "2", sub: "ABC" },
  { key: "3", sub: "DEF" },
  { key: "4", sub: "GHI" },
  { key: "5", sub: "JKL" },
  { key: "6", sub: "MNO" },
  { key: "7", sub: "PQRS" },
  { key: "8", sub: "TUV" },
  { key: "9", sub: "WXYZ" },
  { key: "*", sub: "" },
  { key: "0", sub: "+" },
  { key: "#", sub: "" },
];

export default function DialPad({ onDial, disabled = false }: DialPadProps) {
  const [number, setNumber] = useState("");

  const handleKey = (key: string) => {
    if (disabled) return;
    const next = number + key;
    setNumber(next);
  };

  const handleBackspace = () => {
    setNumber((n) => n.slice(0, -1));
  };

  const handleDial = () => {
    if (!number.trim() || disabled) return;
    onDial(number.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleDial();
    else if (e.key === "Backspace") handleBackspace();
  };

  return (
    <div style={{ padding: "8px 6px", userSelect: "none" }}>
      {/* Input field */}
      <div style={{ position: "relative", marginBottom: 6 }}>
        <input
          type="text"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter number or name..."
          disabled={disabled}
          style={{
            width: "100%",
            padding: "5px 28px 5px 8px",
            background: "#1a1a1a",
            border: "1px solid #555",
            borderRadius: 2,
            color: "#fff",
            fontSize: 14,
            fontFamily: "monospace",
            letterSpacing: "0.05em",
            outline: "none",
            caretColor: "#4caf50",
          }}
        />
        {number && (
          <button
            onClick={handleBackspace}
            style={{
              position: "absolute",
              right: 4,
              top: "50%",
              transform: "translateY(-50%)",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#888",
              fontSize: 14,
              padding: "0 2px",
              lineHeight: 1,
            }}
            title="Backspace"
          >
            ⌫
          </button>
        )}
      </div>

      {/* Keypad grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 3,
          marginBottom: 6,
        }}
      >
        {KEYS.map(({ key, sub }) => (
          <button
            key={key}
            onClick={() => handleKey(key)}
            disabled={disabled}
            style={{
              background: "linear-gradient(180deg, #3a3a3a 0%, #2e2e2e 100%)",
              border: "1px solid #555",
              borderBottom: "2px solid #222",
              borderRadius: 3,
              color: "#e0e0e0",
              cursor: disabled ? "not-allowed" : "pointer",
              padding: "7px 4px 5px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 1,
              transition: "all 0.05s",
              opacity: disabled ? 0.5 : 1,
            }}
            onMouseDown={(e) => {
              if (!disabled) {
                const el = e.currentTarget;
                el.style.background = "linear-gradient(180deg, #2a2a2a 0%, #242424 100%)";
                el.style.borderBottom = "1px solid #222";
                el.style.transform = "translateY(1px)";
              }
            }}
            onMouseUp={(e) => {
              const el = e.currentTarget;
              el.style.background = "linear-gradient(180deg, #3a3a3a 0%, #2e2e2e 100%)";
              el.style.borderBottom = "2px solid #222";
              el.style.transform = "translateY(0)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget;
              el.style.background = "linear-gradient(180deg, #3a3a3a 0%, #2e2e2e 100%)";
              el.style.borderBottom = "2px solid #222";
              el.style.transform = "translateY(0)";
            }}
          >
            <span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1 }}>{key}</span>
            {sub && (
              <span style={{ fontSize: 7, color: "#888", letterSpacing: "0.05em" }}>{sub}</span>
            )}
          </button>
        ))}
      </div>

      {/* Call button */}
      <button
        onClick={handleDial}
        disabled={disabled || !number.trim()}
        style={{
          width: "100%",
          padding: "9px",
          background:
            disabled || !number.trim()
              ? "#2a3a2a"
              : "linear-gradient(180deg, #4caf50 0%, #388e3c 100%)",
          border: "1px solid",
          borderColor:
            disabled || !number.trim() ? "#2a4a2a" : "#2e7d32",
          borderBottom: disabled || !number.trim() ? "2px solid #1a2a1a" : "2px solid #1b5e20",
          borderRadius: 3,
          color: disabled || !number.trim() ? "#3a5a3a" : "#fff",
          cursor: disabled || !number.trim() ? "not-allowed" : "pointer",
          fontSize: 18,
          fontWeight: "bold",
          transition: "all 0.1s",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        <span>📞</span>
        <span style={{ fontSize: 13 }}>Call</span>
      </button>
    </div>
  );
}
