"use client";

import React, { useState } from "react";

type AuthStep = "phone" | "code" | "password";

interface AuthPanelProps {
  onAuthComplete: () => void;
}

function codeTypeLabel(type: string): { icon: string; text: string } {
  if (type.includes("TelegramMessage")) return { icon: "✈️", text: "Код отправлен в Telegram" };
  if (type.includes("Sms")) return { icon: "💬", text: "Код отправлен по SMS" };
  if (type.includes("Call")) return { icon: "📞", text: "Код придёт звонком" };
  if (type.includes("MissedCall")) return { icon: "📳", text: "Код — последние цифры входящего номера" };
  if (type.includes("Fragment")) return { icon: "🔗", text: "Код отправлен через Fragment" };
  if (type === "") return { icon: "📨", text: "Код отправлен" };
  return { icon: "📨", text: "Код отправлен" };
}

function nextCodeTypeLabel(type: string): string {
  if (!type) return "";
  if (type.includes("Sms")) return "Получить SMS вместо этого";
  if (type.includes("TelegramMessage")) return "Отправить в Telegram вместо этого";
  if (type.includes("Call")) return "Получить звонок вместо этого";
  return "Другой способ получения";
}

export default function AuthPanel({ onAuthComplete }: AuthPanelProps) {
  const [step, setStep] = useState<AuthStep>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [codeType, setCodeType] = useState("");
  const [nextCodeType, setNextCodeType] = useState("");

  const handleSendPhone = async () => {
    if (!phone.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await window.electronAPI.auth.post({ phone: phone.trim() });
      if (!data.success) throw new Error(data.error || "Не удалось отправить номер");
      setStep("code");
    } catch (e) {
      setError(String(e).replace("Error: ", ""));
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    setError("");
    try {
      await window.electronAPI.auth.post({ action: "resend_code" });
      setCode("");
    } catch (e) {
      setError(String(e).replace("Error: ", ""));
    } finally {
      setResending(false);
    }
  };

  const handleSendCode = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await window.electronAPI.auth.post({ code: code.trim() });
      if (!data.success) throw new Error(data.error || "Неверный код");
      onAuthComplete();
    } catch (e) {
      setError(String(e).replace("Error: ", ""));
    } finally {
      setLoading(false);
    }
  };

  const handleSendPassword = async () => {
    if (!password.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await window.electronAPI.auth.post({ password: password.trim() });
      if (!data.success) throw new Error(data.error || "Неверный пароль");
      onAuthComplete();
    } catch (e) {
      setError(String(e).replace("Error: ", ""));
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

  const btnPrimary: React.CSSProperties = {
    width: "100%",
    padding: "7px",
    background: loading ? "#1a3a5a" : "linear-gradient(180deg, #2196f3, #1565c0)",
    border: "1px solid #1565c0",
    borderRadius: 2,
    color: loading ? "#888" : "#fff",
    cursor: loading ? "not-allowed" : "pointer",
    fontWeight: 600,
    fontSize: 12,
    marginTop: 2,
  };

  const btnSecondary: React.CSSProperties = {
    width: "100%",
    padding: "6px",
    background: "#333",
    border: "1px solid #555",
    borderRadius: 2,
    color: "#aaa",
    cursor: "pointer",
    fontSize: 12,
    marginTop: 4,
  };

  const { icon: ctIcon, text: ctText } = codeTypeLabel(codeType);
  const resendLabel = nextCodeTypeLabel(nextCodeType);

  return (
    <div style={{ padding: "16px 12px" }}>
      <div style={{ textAlign: "center", marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid #333" }}>
        <div style={{ fontSize: 26, marginBottom: 3 }}>📞</div>
        <div style={{ color: "#e0e0e0", fontWeight: 700, fontSize: 14 }}>TeleVoice</div>
        <div style={{ color: "#666", fontSize: 10 }}>Telegram Softphone</div>
      </div>

      {step === "phone" && (
        <>
          <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
            Введите номер телефона Telegram:
          </div>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+79001234567"
            style={inputStyle}
            onKeyDown={(e) => e.key === "Enter" && handleSendPhone()}
            disabled={loading}
            autoFocus
          />
          <button onClick={handleSendPhone} style={btnPrimary} disabled={loading}>
            {loading ? "Отправка..." : "Отправить код"}
          </button>
        </>
      )}

      {step === "code" && (
        <>
          {codeType && (
            <div style={{ padding: "6px 8px", background: "#1a2a1a", border: "1px solid #2a5a2a", borderRadius: 3, marginBottom: 8, fontSize: 11, color: "#88cc88", display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14 }}>{ctIcon}</span>
              <span>{ctText}</span>
            </div>
          )}

          <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
            Код для <strong style={{ color: "#ccc" }}>{phone}</strong>:
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="12345"
            style={{ ...inputStyle, letterSpacing: "0.2em", fontFamily: "monospace", fontSize: 16, textAlign: "center" }}
            onKeyDown={(e) => e.key === "Enter" && handleSendCode()}
            disabled={loading}
            autoFocus
            maxLength={8}
          />
          <button onClick={handleSendCode} style={btnPrimary} disabled={loading || !code.trim()}>
            {loading ? "Проверка..." : "Подтвердить код"}
          </button>

          {resendLabel && (
            <button onClick={handleResendCode} disabled={resending} style={{ ...btnSecondary, color: resending ? "#666" : "#6ab0f5", borderColor: "#2a4a6a" }}>
              {resending ? "Отправка..." : resendLabel}
            </button>
          )}

          {!resendLabel && (
            <button onClick={handleResendCode} disabled={resending} style={{ ...btnSecondary, color: resending ? "#666" : "#6ab0f5", borderColor: "#2a4a6a" }}>
              {resending ? "Отправка..." : "Повторить отправку кода"}
            </button>
          )}

          <button onClick={() => { setStep("phone"); setCode(""); setError(""); setCodeType(""); setNextCodeType(""); }} style={btnSecondary}>
            ← Назад
          </button>
        </>
      )}

      {step === "password" && (
        <>
          <div style={{ padding: "6px 8px", background: "#1a1a2a", border: "1px solid #2a2a5a", borderRadius: 3, marginBottom: 8, fontSize: 11, color: "#aaaaee", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 14 }}>🔒</span>
            <span>Включена двухэтапная проверка</span>
          </div>
          <div style={{ color: "#aaa", fontSize: 11, marginBottom: 6 }}>
            Введите облачный пароль:
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Пароль"
            style={inputStyle}
            onKeyDown={(e) => e.key === "Enter" && handleSendPassword()}
            disabled={loading}
            autoFocus
          />
          <button onClick={handleSendPassword} style={btnPrimary} disabled={loading}>
            {loading ? "Проверка..." : "Войти"}
          </button>
        </>
      )}

      {error && (
        <div style={{ marginTop: 8, padding: "5px 8px", background: "#2a1a1a", border: "1px solid #5a2a2a", borderRadius: 2, color: "#ff8080", fontSize: 11, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
          <span style={{ flex: 1 }}>{error}</span>
          <button onClick={() => setError("")} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0, flexShrink: 0 }}>
            ×
          </button>
        </div>
      )}

      <div style={{ marginTop: 12, paddingTop: 6, borderTop: "1px solid #2a2a2a", textAlign: "center", color: "#444", fontSize: 10 }}>
        App ID: 31818704 • Ganteg
      </div>
    </div>
  );
}