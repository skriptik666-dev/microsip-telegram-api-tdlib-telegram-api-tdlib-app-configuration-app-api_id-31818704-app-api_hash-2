import { NextRequest, NextResponse } from 'next/server';
import { createCall, acceptCall, discardCall, addUpdateHandler, getClient } from '@/lib/telegram-client';

// In-memory call state store (per server instance)
export type CallEntry = {
  callId: number;
  userId: number;
  direction: 'incoming' | 'outgoing';
  state: string;
  startedAt?: number;
  userName?: string;
};

const activeCalls = new Map<number, CallEntry>();

// Register global update handler once
let handlerRegistered = false;

function ensureUpdateHandler() {
  if (handlerRegistered) return;
  handlerRegistered = true;
  getClient(); // ensure client created
  addUpdateHandler((update) => {
    if (update._ === 'updateCall') {
      const call = update.call;
      if (!call) return;
      const existing = activeCalls.get(call.id);
      if (existing) {
        existing.state = call.state._;
        if (call.state._ === 'callStateReady' && !existing.startedAt) {
          existing.startedAt = Date.now();
        }
        if (
          call.state._ === 'callStateDiscarded' ||
          call.state._ === 'callStateError'
        ) {
          // Keep for a short while for UI to pick up, then remove
          setTimeout(() => activeCalls.delete(call.id), 5000);
        }
      } else if (
        call.state._ !== 'callStateDiscarded' &&
        call.state._ !== 'callStateError'
      ) {
        // Incoming call we haven't tracked yet
        activeCalls.set(call.id, {
          callId: call.id,
          userId: call.user_id,
          direction: call.is_outgoing ? 'outgoing' : 'incoming',
          state: call.state._,
        });
      }
    }
  });
}

export async function GET(): Promise<NextResponse> {
  ensureUpdateHandler();
  const calls = Array.from(activeCalls.values());
  return NextResponse.json({ success: true, data: calls });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  ensureUpdateHandler();
  try {
    const body = await req.json() as {
      action: 'dial' | 'accept' | 'hangup';
      userId?: number;
      callId?: number;
      userName?: string;
    };

    if (body.action === 'dial') {
      const { userId, userName } = body;
      if (!userId) return NextResponse.json({ success: false, error: 'userId required' }, { status: 400 });
      const callId = await createCall(userId);
      activeCalls.set(callId, {
        callId,
        userId,
        direction: 'outgoing',
        state: 'callStatePending',
        userName,
      });
      return NextResponse.json({ success: true, data: { callId } });
    }

    if (body.action === 'accept') {
      const { callId } = body;
      if (!callId) return NextResponse.json({ success: false, error: 'callId required' }, { status: 400 });
      await acceptCall(callId);
      const entry = activeCalls.get(callId);
      if (entry) entry.state = 'callStateExchangingKeys';
      return NextResponse.json({ success: true, data: { callId } });
    }

    if (body.action === 'hangup') {
      const { callId } = body;
      if (!callId) return NextResponse.json({ success: false, error: 'callId required' }, { status: 400 });
      const entry = activeCalls.get(callId);
      const duration = entry?.startedAt ? Math.floor((Date.now() - entry.startedAt) / 1000) : 0;
      await discardCall(callId, false, duration);
      activeCalls.delete(callId);
      return NextResponse.json({ success: true, data: { callId } });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
