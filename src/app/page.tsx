"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import StatusBar from "@/components/ui/StatusBar";
import MenuBar from "@/components/ui/MenuBar";
import DialPad from "@/components/ui/DialPad";
import ActiveCallView from "@/components/ui/ActiveCallView";
import ContactsList, { Contact } from "@/components/ui/ContactsList";
import CallHistory, { CallHistoryEntry } from "@/components/ui/CallHistory";
import AuthPanel from "@/components/ui/AuthPanel";
import AddContactModal from "@/components/ui/AddContactModal";

type Tab = "dialpad" | "contacts" | "history";

interface SessionInfo {
  isAuthenticated: boolean;
  userId?: number;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  displayName?: string;
  authState?: string;
}

interface CallEntry {
  callId: number;
  userId: number;
  direction: "incoming" | "outgoing";
  state: string;
  startedAt?: number;
  userName?: string;
}

export default function Home() {
  const [session, setSession] = useState<SessionInfo>({ isAuthenticated: false });
  const [tab, setTab] = useState<Tab>("dialpad");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsSearch, setContactsSearch] = useState("");
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>([]);
  const [activeCalls, setActiveCalls] = useState<CallEntry[]>([]);
  const [showAddContact, setShowAddContact] = useState(false);
  const [callError, setCallError] = useState("");
  // Refs that survive re-renders
  const historyRef = useRef<CallHistoryEntry[]>([]);
  const prevCallsRef = useRef<CallEntry[]>([]);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Helpers ────────────────────────────────────────────────────
  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  // ── Session check ──────────────────────────────────────────────
  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/auth");
      const data = await res.json() as { success: boolean; data?: SessionInfo };
      if (data.success && data.data) setSession(data.data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { checkSession(); }, [checkSession]);

  // ── Contacts ──────────────────────────────────────────────────
  const loadContacts = useCallback(async (q?: string) => {
    setContactsLoading(true);
    try {
      const url = q ? `/api/telegram/contacts?q=${encodeURIComponent(q)}` : "/api/telegram/contacts";
      const res = await fetch(url);
      const data = await res.json() as { success: boolean; data?: Contact[] };
      if (data.success && data.data) setContacts(data.data);
    } catch { /* ignore */ }
    finally { setContactsLoading(false); }
  }, []);

  useEffect(() => {
    if (session.isAuthenticated && tab === "contacts") {
      loadContacts(contactsSearch || undefined);
    }
  }, [session.isAuthenticated, tab, loadContacts, contactsSearch]);

  // ── Call polling ───────────────────────────────────────────────
  const pollCalls = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/call");
      const data = await res.json() as { success: boolean; data?: CallEntry[] };
      if (!data.success || !data.data) return;

      const prev = prevCallsRef.current;
      const next = data.data;

      // Detect ended calls → history
      for (const prevCall of prev) {
        if (!next.find(c => c.callId === prevCall.callId)) {
          const duration = prevCall.startedAt
            ? Math.floor((Date.now() - prevCall.startedAt) / 1000) : 0;
          const entry: CallHistoryEntry = {
            id: `call-${prevCall.callId}-${Date.now()}`,
            userName: prevCall.userName || `User ${prevCall.userId}`,
            direction: prevCall.direction === "incoming" && !prevCall.startedAt ? "missed" : prevCall.direction,
            timestamp: Date.now(),
            duration,
          };
          historyRef.current = [entry, ...historyRef.current].slice(0, 100);
          setCallHistory([...historyRef.current]);
        }
      }

      prevCallsRef.current = next;
      setActiveCalls(next);
    } catch { /* ignore */ }
  }, []);

  // Fix: start/stop polling correctly tied to authentication state
  useEffect(() => {
    if (!session.isAuthenticated) {
      stopPolling();
      return;
    }
    // Run immediately, then every 1.5s
    void pollCalls();
    pollIntervalRef.current = setInterval(pollCalls, 1500);
    return stopPolling;
  }, [session.isAuthenticated, pollCalls, stopPolling]);

  // ── Call actions ───────────────────────────────────────────────
  const handleDial = useCallback(async (numberOrName: string) => {
    setCallError("");
    try {
      const isPhone = /^\+?[0-9\s\-().]{5,20}$/.test(numberOrName);
      let userId: number | null = null;
      let userName = numberOrName;

      if (isPhone) {
        const res = await fetch("/api/telegram/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: numberOrName, firstName: "Contact" }),
        });
        const data = await res.json() as { success: boolean; data?: { id: number; displayName: string }; error?: string };
        if (data.success && data.data) { userId = data.data.id; userName = data.data.displayName; }
        else { setCallError(data.error || "Пользователь не найден в Telegram"); return; }
      } else {
        const res = await fetch(`/api/telegram/contacts?q=${encodeURIComponent(numberOrName)}`);
        const data = await res.json() as { success: boolean; data?: Contact[] };
        if (data.success && data.data?.length) { userId = data.data[0].id; userName = data.data[0].displayName; }
        else { setCallError("Контакт не найден"); return; }
      }

      const res = await fetch("/api/telegram/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dial", userId, userName }),
      });
      const data = await res.json() as { success: boolean; error?: string };
      if (!data.success) setCallError(data.error || "Не удалось начать звонок");
    } catch (e) { setCallError(String(e)); }
  }, []);

  const handleCallContact = useCallback(async (contact: Contact) => {
    setCallError("");
    try {
      const res = await fetch("/api/telegram/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dial", userId: contact.id, userName: contact.displayName }),
      });
      const data = await res.json() as { success: boolean; error?: string };
      if (!data.success) setCallError(data.error || "Не удалось начать звонок");
    } catch (e) { setCallError(String(e)); }
  }, []);

  const handleHangup = useCallback(async (callId: number) => {
    try {
      await fetch("/api/telegram/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "hangup", callId }),
      });
    } catch { /* ignore */ }
  }, []);

  const handleAccept = useCallback(async (callId: number) => {
    try {
      await fetch("/api/telegram/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept", callId }),
      });
    } catch { /* ignore */ }
  }, []);

  const handleLogout = useCallback(async () => {
    stopPolling();
    try {
      await fetch("/api/telegram/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch { /* ignore */ }
    prevCallsRef.current = [];
    setSession({ isAuthenticated: false });
    setActiveCalls([]);
    setContacts([]);
    setCallHistory([]);
    historyRef.current = [];
  }, [stopPolling]);

  const handleAddContact = useCallback(async (phone: string, name: string) => {
    const res = await fetch("/api/telegram/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, firstName: name }),
    });
    const data = await res.json() as { success: boolean; error?: string };
    if (!data.success) throw new Error(data.error || "Не удалось добавить контакт");
    if (tab === "contacts") loadContacts();
  }, [tab, loadContacts]);

  const handleRedial = useCallback((entry: CallHistoryEntry) => {
    void (async () => {
      const res = await fetch(`/api/telegram/contacts?q=${encodeURIComponent(entry.userName)}`);
      const data = await res.json() as { success: boolean; data?: Contact[] };
      if (data.success && data.data?.length) {
        await handleCallContact(data.data[0]);
      } else {
        setCallError(`Не удалось найти ${entry.userName}`);
      }
    })();
  }, [handleCallContact]);

  // ── Derived state ──────────────────────────────────────────────
  const topCallState = activeCalls.length > 0
    ? activeCalls[0].state === "callStateReady" ? "in_call"
    : activeCalls[0].direction === "incoming" && activeCalls[0].state === "callStatePending" ? "ringing"
    : "dialing"
    : "idle";

  const missedCount = callHistory.filter(c => c.direction === "missed").length;

  const TAB_LABELS: Record<Tab, string> = { dialpad: "Набор", contacts: "Контакты", history: "История" };
  const TAB_ICONS: Record<Tab, string> = { dialpad: "⌨", contacts: "👤", history: "🕐" };

  // ── Render ─────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#111", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "30px 0" }}>
      <div style={{ width: 280, background: "#2b2b2b", border: "1px solid #555", borderRadius: 4, boxShadow: "0 8px 40px rgba(0,0,0,0.7)", display: "flex", flexDirection: "column", overflow: "hidden", userSelect: "none" }}>

        {/* Title bar */}
        <div style={{ background: "linear-gradient(180deg,#2a2a4a,#1a1a32)", padding: "5px 8px", display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #1a1a2a" }}>
          <span style={{ fontSize: 15 }}>📞</span>
          <span style={{ color: "#c0c0e0", fontWeight: 700, fontSize: 12, flex: 1 }}>TeleVoice</span>
          <span style={{ color: "#555", fontSize: 10 }}>Telegram Softphone</span>
        </div>

        <MenuBar onLogout={handleLogout} onAddContact={() => setShowAddContact(true)} isAuthenticated={session.isAuthenticated} />
        <StatusBar isAuthenticated={session.isAuthenticated} displayName={session.displayName} phoneNumber={session.phoneNumber} callState={topCallState} />

        {!session.isAuthenticated ? (
          <AuthPanel onAuthComplete={checkSession} />
        ) : (
          <>
            {/* Active calls */}
            {activeCalls.map(call => (
              <ActiveCallView
                key={call.callId}
                callId={call.callId}
                userName={call.userName || `User ${call.userId}`}
                direction={call.direction}
                callState={call.state}
                startedAt={call.startedAt}
                onHangup={handleHangup}
                onAccept={call.direction === "incoming" ? handleAccept : undefined}
              />
            ))}

            {/* Error banner */}
            {callError && (
              <div style={{ margin: "4px 6px 0", padding: "5px 8px", background: "#2a1a1a", border: "1px solid #5a2a2a", borderRadius: 2, color: "#ff8080", fontSize: 11, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1 }}>{callError}</span>
                <button onClick={() => setCallError("")} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
              </div>
            )}

            {/* Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #3a3a3a", background: "#252525" }}>
              {(["dialpad", "contacts", "history"] as Tab[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  style={{ flex: 1, padding: "5px 4px", background: tab === t ? "#2b2b2b" : "transparent", border: "none", borderBottom: tab === t ? "2px solid #2196f3" : "2px solid transparent", color: tab === t ? "#e0e0e0" : "#777", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}
                >
                  <span>{TAB_ICONS[t]}</span>
                  <span>{TAB_LABELS[t]}</span>
                  {t === "history" && missedCount > 0 && (
                    <span style={{ background: "#f44336", borderRadius: 8, padding: "0 4px", fontSize: 9, color: "#fff", lineHeight: "14px", minWidth: 14, textAlign: "center" }}>
                      {missedCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div>
              {tab === "dialpad" && <DialPad onDial={handleDial} disabled={activeCalls.length > 0} />}

              {tab === "contacts" && (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ padding: "5px 6px", borderBottom: "1px solid #333" }}>
                    <input
                      type="text"
                      value={contactsSearch}
                      onChange={e => setContactsSearch(e.target.value)}
                      placeholder="Поиск контактов..."
                      style={{ width: "100%", padding: "4px 8px", background: "#1a1a1a", border: "1px solid #444", borderRadius: 2, color: "#ccc", fontSize: 12, outline: "none" }}
                    />
                  </div>
                  <div style={{ maxHeight: 280, overflowY: "auto" }}>
                    <ContactsList contacts={contacts} onCall={handleCallContact} loading={contactsLoading} searchQuery={contactsSearch} />
                  </div>
                </div>
              )}

              {tab === "history" && (
                <div style={{ maxHeight: 280, overflowY: "auto" }}>
                  <CallHistory entries={callHistory} onCall={handleRedial} />
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {showAddContact && (
        <AddContactModal onClose={() => setShowAddContact(false)} onAdd={handleAddContact} />
      )}
    </div>
  );
}
