import { NextRequest, NextResponse } from 'next/server';
import { createCall, acceptCall, discardCall, addUpdateHandler, getClient } from '@/lib/telegram-client';

// ── Types ─────────────────────────────────────────────────────────────────────

export type CallEntry = {
  callId: number;
  userId: number;
  direction: 'incoming' | 'outgoing';
  state: string;
  startedAt?: number;
  userName?: string;
};

// ── Global state on globalThis to survive Next.js hot-reload ─────────────────

declare global {
  var __call_active: Map<number, CallEntry> | undefined;
  var __call_handler_registered: boolean | undefined;
}

function getActiveCalls(): Map<number, CallEntry> {
  if (!globalThis.__call_active) {
    globalThis.__call_active = new Map();
  }
  return globalThis.__call_active;
}

function ensureUpdateHandler() {
  if (globalThis.__call_handler_registered) return;
  globalThis.__call_handler_registered = true;
  getClient(); // ensure client exists
  addUpdateHandler((update) => {
    if (update._ !== 'updateCall') return;
    const call = update.call;
    if (!call) return;

    const calls = getActiveCalls();
    const existing = calls.get(call.id);

    if (existing) {
      existing.state = call.state._;
      if (call.state._ === 'callStateReady' && !existing.startedAt) {
        existing.startedAt = Date.now();
      }
      if (call.state._ === 'callStateDiscarded' || call.state._ === 'callStateError') {
        setTimeout(() => calls.delete(call.id), 5000);
      }
    } else if (call.state._ !== 'callStateDiscarded' && call.state._ !== 'callStateError') {
      // New incoming call
      calls.set(call.id, {
        callId: call.id,
        userId: call.user_id,
        direction: call.is_outgoing ? 'outgoing' : 'incoming',
        state: call.state._,
      });
    }
  });
}

// ── Route handlers ────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  ensureUpdateHandler();
  const calls = Array.from(getActiveCalls().values());
  return NextResponse.json({ success: true, data: calls });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  ensureUpdateHandler();
  try {
    const body = await req.json() as {
      action: 'dial' | 'accept' | 'hangup' | 'dtmf';
      userId?: number;
      callId?: number;
      userName?: string;
      digit?: string;
    };

    const calls = getActiveCalls();

    // ── Dial ─────────────────────────────────────────────────────
    if (body.action === 'dial') {
      const { userId, userName } = body;
      if (!userId) {
        return NextResponse.json({ success: false, error: 'userId required' }, { status: 400 });
      }
      const callId = await createCall(userId);
      calls.set(callId, {
        callId,
        userId,
        direction: 'outgoing',
        state: 'callStatePending',
        userName,
      });
      return NextResponse.json({ success: true, data: { callId } });
    }

    // ── Accept ────────────────────────────────────────────────────
    if (body.action === 'accept') {
      const { callId } = body;
      if (!callId) {
        return NextResponse.json({ success: false, error: 'callId required' }, { status: 400 });
      }
      await acceptCall(callId);
      const entry = calls.get(callId);
      if (entry) entry.state = 'callStateExchangingKeys';
      return NextResponse.json({ success: true, data: { callId } });
    }

    // ── Hangup ────────────────────────────────────────────────────
    if (body.action === 'hangup') {
      const { callId } = body;
      if (!callId) {
        return NextResponse.json({ success: false, error: 'callId required' }, { status: 400 });
      }
      const entry = calls.get(callId);
      const duration = entry?.startedAt
        ? Math.floor((Date.now() - entry.startedAt) / 1000)
        : 0;
      await discardCall(callId, false, duration);
      calls.delete(callId);
      return NextResponse.json({ success: true, data: { callId } });
    }

    // ── DTMF (send digit during active call) ──────────────────────
    if (body.action === 'dtmf') {
      const { callId, digit } = body;
      if (!callId || !digit) {
        return NextResponse.json({ success: false, error: 'callId and digit required' }, { status: 400 });
      }
      // TDLib does not have a direct DTMF method; we play tones locally.
      // Return success so UI plays audio feedback.
      return NextResponse.json({ success: true, data: { digit } });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
