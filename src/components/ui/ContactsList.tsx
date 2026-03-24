"use client";

import React from "react";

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

export default function ContactsList({ contacts, onCall, loading, searchQuery }: ContactsListProps) {
  if (loading) {
    return (
      <div
        style={{
          padding: "16px 8px",
          textAlign: "center",
          color: "#666",
          fontSize: 12,
        }}
      >
        Loading contacts...
      </div>
    );
  }

  if (!contacts.length) {
    return (
      <div
        style={{
          padding: "16px 8px",
          textAlign: "center",
          color: "#666",
          fontSize: 12,
        }}
      >
        {searchQuery ? `No contacts found for "${searchQuery}"` : "No contacts"}
      </div>
    );
  }

  return (
    <div style={{ overflowY: "auto", maxHeight: "100%", flex: 1 }}>
      {contacts.map((contact) => (
        <div
          key={contact.id}
          style={{
            display: "flex",
            alignItems: "center",
            padding: "5px 8px",
            gap: 8,
            borderBottom: "1px solid #2a2a2a",
            cursor: "default",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLDivElement).style.background = "#303030";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLDivElement).style.background = "transparent";
          }}
        >
          {/* Avatar */}
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: `hsl(${(contact.id * 47) % 360}, 40%, 35%)`,
              border: "1px solid #444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ddd",
              fontSize: 13,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {contact.displayName.charAt(0).toUpperCase()}
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                color: "#d0d0d0",
                fontSize: 12,
                fontWeight: 500,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {contact.displayName}
            </div>
            {contact.phoneNumber && (
              <div
                style={{
                  color: "#666",
                  fontSize: 10,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {contact.phoneNumber}
              </div>
            )}
          </div>

          {/* Call button */}
          <button
            onClick={() => onCall(contact)}
            title={`Call ${contact.displayName}`}
            style={{
              background: "linear-gradient(180deg, #4caf50, #388e3c)",
              border: "1px solid #2e7d32",
              borderRadius: 2,
              color: "#fff",
              cursor: "pointer",
              padding: "3px 7px",
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            📞
          </button>
        </div>
      ))}
    </div>
  );
}
