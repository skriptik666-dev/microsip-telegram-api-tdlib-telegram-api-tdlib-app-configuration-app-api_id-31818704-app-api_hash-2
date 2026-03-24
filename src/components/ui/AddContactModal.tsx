"use client";

import React, { useState } from "react";

interface AddContactModalProps {
  onClose: () => void;
  onAdd: (phone: string, name: string) => Promise<void>;
}

export default function AddContactModal({ onClose, onAdd }: AddContactModalProps) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAdd = async () => {
    if (!phone.trim()) { setError("Phone number required"); return; }
    setLoading(true);
    setError("");
    try {
      await onAdd(phone.trim(), name.trim() || "Contact");
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "5px 8px",
    background: "#1a1a1a",
    border: "1px solid #555",
    borderRadius: 2,
    color: "#e0e0e0",
    fontSize: 12,
    outline: "none",
    marginBottom: 6,
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: "#2b2b2b",
          border: "1px solid #555",
          borderRadius: 4,
          width: 260,
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
        }}
        className="animate-fade-in"
      >
        {/* Title bar */}
        <div
          style={{
            background: "#1a1a2e",
            padding: "6px 10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderRadius: "4px 4px 0 0",
            fontSize: 12,
            fontWeight: 600,
            color: "#ccc",
          }}
        >
          <span>Add Contact</span>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#888",
              cursor: "pointer",
              fontSize: 14,
              lineHeight: 1,
              padding: "0 2px",
            }}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "12px 12px 10px" }}>
          <label style={{ color: "#aaa", fontSize: 11, display: "block", marginBottom: 2 }}>
            Phone number *
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1234567890"
            style={inputStyle}
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <label style={{ color: "#aaa", fontSize: 11, display: "block", marginBottom: 2 }}>
            Name (optional)
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contact name"
            style={inputStyle}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />

          {error && (
            <div
              style={{
                padding: "4px 8px",
                background: "#2a1a1a",
                border: "1px solid #5a2a2a",
                borderRadius: 2,
                color: "#ff6b6b",
                fontSize: 11,
                marginBottom: 6,
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <button
              onClick={handleAdd}
              disabled={loading}
              style={{
                flex: 1,
                padding: "5px",
                background: loading ? "#1a3a5a" : "linear-gradient(180deg, #2196f3, #1565c0)",
                border: "1px solid #1565c0",
                borderRadius: 2,
                color: loading ? "#888" : "#fff",
                cursor: loading ? "not-allowed" : "pointer",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {loading ? "Adding..." : "Add"}
            </button>
            <button
              onClick={onClose}
              style={{
                padding: "5px 12px",
                background: "#383838",
                border: "1px solid #555",
                borderRadius: 2,
                color: "#aaa",
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
