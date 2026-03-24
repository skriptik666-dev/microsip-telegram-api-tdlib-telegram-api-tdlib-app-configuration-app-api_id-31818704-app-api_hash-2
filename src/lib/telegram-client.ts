/**
 * Telegram TDLib client singleton for server-side use.
 * Uses tdl + prebuilt-tdlib binaries.
 *
 * We store the client on globalThis so it survives Next.js hot-reloads in dev.
 * tdl.configure() must be called exactly once before any client is created.
 */

const tdl = require('tdl') as typeof import('tdl');
const { getTdjson } = require('prebuilt-tdlib') as typeof import('prebuilt-tdlib');
import type { Update } from 'tdlib-types';

const API_ID = 31818704;
const API_HASH = '2e12474990ebaa58d90323e14a403c8f';

// ── Global state stored on globalThis to survive hot-reload ──────────────────
declare global {
  var __tdl_configured: boolean | undefined;
  var __tdl_client: ReturnType<typeof tdl.createClient> | null | undefined;
}

if (!globalThis.__tdl_configured) {
  try {
    tdl.configure({ tdjson: getTdjson(), verbosityLevel: 1 });
  } catch {
    // Already configured — safe to ignore
  }
  globalThis.__tdl_configured = true;
}

const path = require('path') as typeof import('path');

const isWindows = process.platform === 'win32';
const tempDir = isWindows 
  ? path.join(process.env.APPDATA || process.env.TEMP || '', 'TelegramMicrosip')
  : '/tmp/tg-microsip';

export function getClient(): ReturnType<typeof tdl.createClient> {
  if (!globalThis.__tdl_client) {
    globalThis.__tdl_client = tdl.createClient({
      apiId: API_ID,
      apiHash: API_HASH,
      databaseDirectory: path.join(tempDir, 'db'),
      filesDirectory: path.join(tempDir, 'files'),
      databaseEncryptionKey: '',
    });
    globalThis.__tdl_client.on('error', (err: Error) => {
      console.error('[TDLib] Error:', err);
    });
  }
  return globalThis.__tdl_client;
}

// ── Types ─────────────────────────────────────────────────────────────────────

export type TdUser = {
  _: 'user';
  id: number;
  first_name: string;
  last_name: string;
  username: { _: 'username'; editable_username: string } | { _: 'usernames'; active_usernames: string[] } | null;
  phone_number: string;
  type: { _: string };
  status: { _: string };
};

export type TdCallState =
  | { _: 'callStatePending'; is_created: boolean; is_received: boolean }
  | { _: 'callStateExchangingKeys' }
  | { _: 'callStateReady'; protocol: unknown; servers: unknown[]; config: string; encryption_key: string; emojis: string[] }
  | { _: 'callStateHangingUp' }
  | { _: 'callStateDiscarded'; reason: { _: string }; need_rating: boolean; need_debug_information: boolean }
  | { _: 'callStateError'; error: { code: number; message: string } };

export type TdCall = {
  _: 'call';
  id: number;
  user_id: number;
  is_outgoing: boolean;
  is_video: boolean;
  state: TdCallState;
};

// ── Update handlers ───────────────────────────────────────────────────────────

type UpdateHandler = (update: Update) => void;

// Store handlers on globalThis too so they aren't duplicated on hot-reload
declare global {
  var __tdl_handlers: UpdateHandler[] | undefined;
  var __tdl_main_handler_registered: boolean | undefined;
}

if (!globalThis.__tdl_handlers) {
  globalThis.__tdl_handlers = [];
}

function ensureMainHandler() {
  if (globalThis.__tdl_main_handler_registered) return;
  globalThis.__tdl_main_handler_registered = true;
  getClient().on('update', (update: Update) => {
    for (const h of globalThis.__tdl_handlers ?? []) {
      try { h(update); } catch { /* ignore */ }
    }
  });
}

export function addUpdateHandler(handler: UpdateHandler): () => void {
  ensureMainHandler();
  const handlers = globalThis.__tdl_handlers!;
  if (!handlers.includes(handler)) handlers.push(handler);
  return () => {
    const idx = handlers.indexOf(handler);
    if (idx !== -1) handlers.splice(idx, 1);
  };
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function sendPhoneNumber(phone: string): Promise<void> {
  const c = getClient();
  await c.invoke({
    _: 'setAuthenticationPhoneNumber',
    phone_number: phone,
    settings: {
      _: 'phoneNumberAuthenticationSettings',
      allow_flash_call: false,
      allow_missed_call: false,
      is_current_phone_number: false,
      allow_sms_retriever_api: false,
      authentication_tokens: [],
    },
  });
}

export async function resendCode(): Promise<{ codeType: string; nextCodeType: string }> {
  const c = getClient();
  // resendAuthenticationCode returns 'ok'; we then read the updated state
  await c.invoke({ _: 'resendAuthenticationCode' });
  return getCodeInfo();
}

export async function getCodeInfo(): Promise<{ codeType: string; nextCodeType: string }> {
  const c = getClient();
  const state = await c.invoke({ _: 'getAuthorizationState' }) as unknown as {
    _: string;
    code_info?: {
      type?: { _: string };
      next_type?: { _: string };
      timeout?: number;
    };
  };
  return {
    codeType: state?.code_info?.type?._ || '',
    nextCodeType: state?.code_info?.next_type?._ || '',
  };
}

export async function sendCode(code: string): Promise<void> {
  const c = getClient();
  await c.invoke({ _: 'checkAuthenticationCode', code });
}

export async function sendPassword(password: string): Promise<void> {
  const c = getClient();
  await c.invoke({ _: 'checkAuthenticationPassword', password });
}

export async function getAuthState(): Promise<string> {
  const c = getClient();
  const state = await c.invoke({ _: 'getAuthorizationState' });
  return (state as { _: string })._;
}

export async function getMe(): Promise<TdUser> {
  const c = getClient();
  return await c.invoke({ _: 'getMe' }) as unknown as TdUser;
}

export async function logOut(): Promise<void> {
  const c = getClient();
  await c.invoke({ _: 'logOut' });
  // Reset the client so next login starts fresh
  globalThis.__tdl_client = null;
  globalThis.__tdl_main_handler_registered = false;
}

// ── Contacts ──────────────────────────────────────────────────────────────────

export async function getContacts(): Promise<TdUser[]> {
  const c = getClient();
  const result = await c.invoke({ _: 'getContacts' }) as unknown as { user_ids: number[] };
  return fetchUsers(c, result.user_ids || [], 50);
}

export async function searchContacts(query: string, limit = 20): Promise<TdUser[]> {
  const c = getClient();
  const result = await c.invoke({ _: 'searchContacts', query, limit }) as unknown as { user_ids: number[] };
  return fetchUsers(c, result.user_ids || [], limit);
}

export async function importContactByPhone(phone: string, firstName: string): Promise<TdUser | null> {
  const c = getClient();
  const result = await c.invoke({
    _: 'importContacts',
    contacts: [{
      _: 'importedContact',
      phone_number: phone,
      first_name: firstName,
      last_name: '',
    }],
  }) as unknown as { user_ids: number[] };

  const uid = (result.user_ids || [])[0];
  if (!uid) return null;
  try {
    return await c.invoke({ _: 'getUser', user_id: uid }) as unknown as TdUser;
  } catch {
    return null;
  }
}

async function fetchUsers(
  c: ReturnType<typeof tdl.createClient>,
  ids: number[],
  limit: number
): Promise<TdUser[]> {
  const users: TdUser[] = [];
  for (const uid of ids.slice(0, limit)) {
    try {
      const user = await c.invoke({ _: 'getUser', user_id: uid }) as unknown as TdUser;
      users.push(user);
    } catch { /* skip */ }
  }
  return users;
}

// ── Calls ─────────────────────────────────────────────────────────────────────

export async function createCall(userId: number, isVideo = false): Promise<number> {
  const c = getClient();
  const result = await c.invoke({
    _: 'createCall',
    user_id: userId,
    protocol: {
      _: 'callProtocol',
      udp_p2p: true,
      udp_reflector: true,
      min_layer: 65,
      max_layer: 65,
      library_versions: ['2.4.4', '3.0.0'],
    },
    is_video: isVideo,
  }) as unknown as { id: number };
  return result.id;
}

export async function acceptCall(callId: number): Promise<void> {
  const c = getClient();
  await c.invoke({
    _: 'acceptCall',
    call_id: callId,
    protocol: {
      _: 'callProtocol',
      udp_p2p: true,
      udp_reflector: true,
      min_layer: 65,
      max_layer: 65,
      library_versions: ['2.4.4', '3.0.0'],
    },
  });
}

export async function discardCall(callId: number, isDisconnect = false, duration = 0): Promise<void> {
  const c = getClient();
  await c.invoke({
    _: 'discardCall',
    call_id: callId,
    is_disconnected: isDisconnect,
    duration,
    is_video: false,
    connection_id: 0,
  });
}

export async function sendCallSignalingData(callId: number, data: string): Promise<void> {
  const c = getClient();
  await c.invoke({
    _: 'sendCallSignalingData',
    call_id: callId,
    data,
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getUserDisplayName(user: TdUser): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  return parts.join(' ') || user.phone_number || `User ${user.id}`;
}
