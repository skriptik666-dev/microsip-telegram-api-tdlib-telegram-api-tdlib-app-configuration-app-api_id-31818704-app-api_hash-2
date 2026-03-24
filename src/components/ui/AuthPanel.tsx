"use client";

import React, { useState } from "react";

type AuthStep = "phone" | "code" | "password" | "done";

interface AuthPanelProps {
  onAuthComplete: () => void;
}

export default function AuthPanel({ onAuthComplete }: AuthPanelProps) {
  const [step, setStep] = useState<AuthStep>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendPhone = async () => {
    if (!phone.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/telegram/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_phone", phone: phone.trim() }),
      });
      const data = await res.json() as { success: boolean; error?: string };
      if (!data.success) throw new Error(data.error || "Failed");
      setStep("code");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/telegram/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_code", code: code.trim() }),
      });
      const data = await res.json() as { success: boolean; data?: { authState: string }; error?: string };
      if (!data.success) throw new Error(data.error || "Failed");
      const authState = data.data?.authState || "";
      if (authState === "authorizationStateWaitPassword") {
        setStep("password");
      } else if (authState === "authorizationStateReady") {
        onAuthComplete();
      } else {
        setError(`Unexpected auth state: ${authState}`);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleSendPassword = async () => {
    if (!password.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/telegram/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_password", password: password.trim() }),
      });
      const data = await res.json() as { success: boolean; data?: { authState: string }; error?: string };
      if (!data.success) throw new Error(data.error || "Failed");
      const authState = data.data?.authState || "";
      if (authState === "authorizationStateReady") {
        onAuthComplete();
      } else {
        setError(`Unexpected auth state: ${authState}`);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "6px 8px",
    background: "#1a1a1a",
    border: "1px solid #555",
    borderRadius: 2,
    color: "#e0e0e0",
    fontSize: 13,
    outline: "none",
    marginBottom: 6,
  };

  const btnStyle: React.CSSProperties = {
    width: "100%",
    padding: "7px",
    background: loading
      ? "#1a3a5a"
      : "linear-gradient(180deg, #2196f3, #1565c0)",
    border: "1px solid #1565c0",
    borderRadius: 2,
    color: loading ? "#888" : "#fff",
    cursor: loading ? "not-allowed" : "pointer",
    fontWeight: 600,
    fontSize: 12,
    marginTop: 2,
  };

  return (
    <div style={{ padding: "16px 12px" }}>
      {/* Logo / Header */}
      <div
        style={{
          textAlign: "center",
          marginBottom: 16,
          padding: "10px 0",
          borderBottom: "1px solid #333",
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 4 }}>📞</div>
        <div style={{ color: "#e0e0e0", fontWeight: 700, fontSize: 14 }}>TeleVoice</div>
        <div style={{ color: "#666", fontSize: 10 }}>Telegram Softphone</div>
      </div>

      {/* Steps */}
      {step === "phone" && (
        <>
          <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
            Enter your Telegram phone number:
          </div>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1234567890"
            style={inputStyle}
            onKeyDown={(e) => e.key === "Enter" && handleSendPhone()}
            disabled={loading}
            autoFocus
          />
          <button onClick={handleSendPhone} style={btnStyle} disabled={loading}>
            {loading ? "Sending..." : "Send Code"}
          </button>
        </>
      )}

      {step === "code" && (
        <>
          <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
            Enter the code sent to <strong style={{ color: "#ccc" }}>{phone}</strong>:
          </div>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="12345"
            style={{ ...inputStyle, letterSpacing: "0.15em", fontFamily: "monospace" }}
            onKeyDown={(e) => e.key === "Enter" && handleSendCode()}
            disabled={loading}
            autoFocus
            maxLength={8}
          />
          <button onClick={handleSendCode} style={btnStyle} disabled={loading}>
            {loading ? "Verifying..." : "Verify Code"}
          </button>
          <button
            onClick={() => { setStep("phone"); setCode(""); setError(""); }}
            style={{
              ...btnStyle,
              background: "#333",
              border: "1px solid #555",
              color: "#aaa",
              marginTop: 4,
            }}
          >
            Back
          </button>
        </>
      )}

      {step === "password" && (
        <>
          <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
            Two-step verification — enter your cloud password:
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            style={inputStyle}
            onKeyDown={(e) => e.key === "Enter" && handleSendPassword()}
            disabled={loading}
            autoFocus
          />
          <button onClick={handleSendPassword} style={btnStyle} disabled={loading}>
            {loading ? "Verifying..." : "Submit"}
          </button>
        </>
      )}

      {error && (
        <div
          style={{
            marginTop: 8,
            padding: "5px 8px",
            background: "#2a1a1a",
            border: "1px solid #5a2a2a",
            borderRadius: 2,
            color: "#ff6b6b",
            fontSize: 11,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          marginTop: 12,
          padding: "6px 0 0",
          borderTop: "1px solid #2a2a2a",
          textAlign: "center",
          color: "#444",
          fontSize: 10,
        }}
      >
        App ID: 31818704 • Ganteg
      </div>
    </div>
  );
}
