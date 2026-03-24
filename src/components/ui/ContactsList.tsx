"use client";

import React, { useState, useEffect } from "react";

export interface Contact {
  id: number;
  displayName: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

interface ContactsListProps {
  contacts: Contact[];
  onCall: (contact: Contact) => void;
  loading?: boolean;
  searchQuery?: string;
}

// Feature 3: Notes stored in localStorage
function getNotes(): Record<number, string> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem("contact-notes") || "{}"); } catch { return {}; }
}
function saveNote(id: number, text: string) {
  const notes = getNotes();
  if (text.trim()) notes[id] = text.trim();
  else delete notes[id];
  localStorage.setItem("contact-notes", JSON.stringify(notes));
}

export default function ContactsList({ contacts, onCall, loading, searchQuery }: ContactsListProps) {
  const [notes, setNotes] = useState<Record<number, string>>(getNotes);
  const [editingNote, setEditingNote] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");

  const handleNoteOpen = (contact: Contact) => {
    setEditingNote(contact.id);
    setNoteText(notes[contact.id] || "");
  };

  const handleNoteSave = (id: number) => {
    saveNote(id, noteText);
    setNotes(n => {
      const next = { ...n };
      if (noteText.trim()) next[id] = noteText.trim();
      else delete next[id];
      return next;
    });
    setEditingNote(null);
  };

  if (loading) {
    return <div style={{ padding: "14px 8px", textAlign: "center", color: "#666", fontSize: 11 }}>Загрузка контактов...</div>;
  }
  if (!contacts.length) {
    return (
      <div style={{ padding: "14px 8px", textAlign: "center", color: "#666", fontSize: 11 }}>
        {searchQuery ? `Контакт «${searchQuery}» не найден` : "Нет контактов"}
      </div>
    );
  }

  return (
    <div style={{ overflowY: "auto" }}>
      {contacts.map(contact => (
        <div key={contact.id}>
          <div
            style={{ display: "flex", alignItems: "center", padding: "5px 8px", gap: 8, borderBottom: editingNote === contact.id ? "none" : "1px solid #2a2a2a", cursor: "default" }}
            onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = "#303030"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}
          >
            {/* Avatar */}
            <div style={{
              width: 30, height: 30, borderRadius: "50%",
              background: `hsl(${(contact.id * 47) % 360},40%,33%)`,
              border: "1px solid #444",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#ddd", fontSize: 12, fontWeight: 600, flexShrink: 0,
            }}>
              {contact.displayName.charAt(0).toUpperCase()}
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: "#d0d0d0", fontSize: 12, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {contact.displayName}
              </div>
              {contact.phoneNumber && (
                <div style={{ color: "#555", fontSize: 10 }}>{contact.phoneNumber}</div>
              )}
              {/* Feature 3: note preview */}
              {notes[contact.id] && editingNote !== contact.id && (
                <div style={{ color: "#6a8a6a", fontSize: 10, fontStyle: "italic", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  📝 {notes[contact.id]}
                </div>
              )}
            </div>

            {/* Feature 3: note button */}
            <button
              onClick={() => editingNote === contact.id ? setEditingNote(null) : handleNoteOpen(contact)}
              title="Заметка"
              style={{
                background: notes[contact.id] ? "#1a2a1a" : "#2a2a2a",
                border: `1px solid ${notes[contact.id] ? "#2a4a2a" : "#444"}`,
                borderRadius: 2, color: notes[contact.id] ? "#6caf6c" : "#666",
                cursor: "pointer", padding: "2px 5px", fontSize: 10, flexShrink: 0,
              }}
            >
              📝
            </button>

            {/* Call button */}
            <button
              onClick={() => onCall(contact)}
              title={`Позвонить ${contact.displayName}`}
              style={{ background: "linear-gradient(180deg,#4caf50,#388e3c)", border: "1px solid #2e7d32", borderRadius: 2, color: "#fff", cursor: "pointer", padding: "3px 7px", fontSize: 12, flexShrink: 0 }}
            >
              📞
            </button>
          </div>

          {/* Feature 3: note editor */}
          {editingNote === contact.id && (
            <div style={{ padding: "4px 8px 6px", borderBottom: "1px solid #2a2a2a", background: "#1e2e1e" }}>
              <textarea
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                placeholder="Добавить заметку..."
                rows={2}
                autoFocus
                style={{
                  width: "100%", resize: "none",
                  padding: "3px 6px",
                  background: "#141e14", border: "1px solid #2a4a2a", borderRadius: 2,
                  color: "#aacaaa", fontSize: 11, outline: "none",
                  fontFamily: "inherit",
                }}
                onKeyDown={e => { if (e.key === "Enter" && e.ctrlKey) handleNoteSave(contact.id); if (e.key === "Escape") setEditingNote(null); }}
              />
              <div style={{ display: "flex", gap: 4, marginTop: 3 }}>
                <button
                  onClick={() => handleNoteSave(contact.id)}
                  style={{ flex: 1, padding: "3px", background: "#2a4a2a", border: "1px solid #3a6a3a", borderRadius: 2, color: "#8ccc8c", cursor: "pointer", fontSize: 10 }}
                >
                  Сохранить (Ctrl+Enter)
                </button>
                <button
                  onClick={() => setEditingNote(null)}
                  style={{ padding: "3px 8px", background: "#2a2a2a", border: "1px solid #444", borderRadius: 2, color: "#888", cursor: "pointer", fontSize: 10 }}
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
