"use client";

import React, { useState, useRef, useEffect } from "react";

interface MenuBarProps {
  onLogout: () => void;
  onAddContact: () => void;
  isAuthenticated: boolean;
}

export default function MenuBar({ onLogout, onAddContact, isAuthenticated }: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const menuBtnStyle: React.CSSProperties = {
    background: "none",
    border: "none",
    color: "#ccc",
    cursor: "pointer",
    padding: "2px 8px",
    fontSize: 12,
    borderRadius: 2,
    height: "100%",
    display: "flex",
    alignItems: "center",
  };

  const dropdownStyle: React.CSSProperties = {
    position: "absolute",
    top: "100%",
    left: 0,
    background: "#252535",
    border: "1px solid #444",
    borderTop: "none",
    minWidth: 160,
    zIndex: 999,
    boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
  };

  const itemStyle: React.CSSProperties = {
    display: "block",
    width: "100%",
    textAlign: "left",
    background: "none",
    border: "none",
    color: "#ccc",
    cursor: "pointer",
    padding: "6px 12px",
    fontSize: 12,
  };

  const sepStyle: React.CSSProperties = {
    borderTop: "1px solid #3a3a4a",
    margin: "2px 0",
  };

  return (
    <div
      ref={menuRef}
      style={{
        background: "#252535",
        borderBottom: "1px solid #1a1a2a",
        height: 22,
        display: "flex",
        alignItems: "center",
        position: "relative",
        fontSize: 12,
      }}
    >
      {/* File menu */}
      <div style={{ position: "relative" }}>
        <button
          style={{
            ...menuBtnStyle,
            background: openMenu === "file" ? "#363650" : "none",
          }}
          onClick={() => setOpenMenu(openMenu === "file" ? null : "file")}
        >
          File
        </button>
        {openMenu === "file" && (
          <div style={dropdownStyle}>
            {isAuthenticated && (
              <>
                <button
                  style={itemStyle}
                  onClick={() => { onAddContact(); setOpenMenu(null); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#363650"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; }}
                >
                  Add Contact...
                </button>
                <div style={sepStyle} />
                <button
                  style={itemStyle}
                  onClick={() => { onLogout(); setOpenMenu(null); }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#363650"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; }}
                >
                  Log Out
                </button>
                <div style={sepStyle} />
              </>
            )}
            <button
              style={itemStyle}
              onClick={() => { window.close(); }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#363650"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; }}
            >
              Exit
            </button>
          </div>
        )}
      </div>

      {/* Help menu */}
      <div style={{ position: "relative" }}>
        <button
          style={{
            ...menuBtnStyle,
            background: openMenu === "help" ? "#363650" : "none",
          }}
          onClick={() => setOpenMenu(openMenu === "help" ? null : "help")}
        >
          Help
        </button>
        {openMenu === "help" && (
          <div style={dropdownStyle}>
            <button
              style={itemStyle}
              onClick={() => {
                alert("TeleVoice v1.0\nTelegram-based softphone\nApp ID: 31818704");
                setOpenMenu(null);
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#363650"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; }}
            >
              About TeleVoice
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
