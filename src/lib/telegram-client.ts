/**
 * Telegram TDLib client singleton for server-side use.
 * Uses tdl + prebuilt-tdlib binaries.
 */

const tdl = require('tdl') as typeof import('tdl');
const { getTdjson } = require('prebuilt-tdlib') as typeof import('prebuilt-tdlib');
import type { Update } from 'tdlib-types';

const API_ID = 31818704;
const API_HASH = '2e12474990ebaa58d90323e14a403c8f';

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

let client: ReturnType<typeof tdl.createClient> | null = null;
let configured = false;

export function getClient(): ReturnType<typeof tdl.createClient> {
  if (!client) {
    if (!configured) {
      tdl.configure({ tdjson: getTdjson(), verbosityLevel: 1 });
      configured = true;
    }
    client = tdl.createClient({
      apiId: API_ID,
      apiHash: API_HASH,
      databaseDirectory: '/tmp/tg-microsip-db',
      filesDirectory: '/tmp/tg-microsip-files',
      databaseEncryptionKey: '',
    });
    client.on('error', (err: Error) => {
      console.error('[TDLib] Error:', err);
    });
  }
  return client;
}

// Global update handlers registry
type UpdateHandler = (update: Update) => void;
const updateHandlers: UpdateHandler[] = [];

export function addUpdateHandler(handler: UpdateHandler): () => void {
  const c = getClient();
  c.on('update', handler);
  updateHandlers.push(handler);
  return () => {
    c.off('update', handler);
    const idx = updateHandlers.indexOf(handler);
    if (idx !== -1) updateHandlers.splice(idx, 1);
  };
}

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
  const result = await c.invoke({ _: 'resendAuthenticationCode' }) as unknown as {
    code_info?: {
      type?: { _: string };
      next_type?: { _: string };
    };
  };
  return {
    codeType: result?.code_info?.type?._ || 'authenticationCodeTypeSms',
    nextCodeType: result?.code_info?.next_type?._ || '',
  };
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
  await c.invoke({
    _: 'checkAuthenticationCode',
    code,
  });
}

export async function sendPassword(password: string): Promise<void> {
  const c = getClient();
  await c.invoke({
    _: 'checkAuthenticationPassword',
    password,
  });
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

export async function searchContacts(query: string, limit = 20): Promise<TdUser[]> {
  const c = getClient();
  const result = await c.invoke({
    _: 'searchContacts',
    query,
    limit,
  }) as { _: string; user_ids: number[] };
  const users: TdUser[] = [];
  for (const uid of (result.user_ids || []).slice(0, limit)) {
    try {
      const user = await c.invoke({ _: 'getUser', user_id: uid }) as unknown as TdUser;
      users.push(user);
    } catch {
      // ignore
    }
  }
  return users;
}

export async function importContactByPhone(phone: string, firstName: string): Promise<TdUser | null> {
  const c = getClient();
  const result = await c.invoke({
    _: 'importContacts',
    contacts: [
      {
        _: 'importedContact',
        phone_number: phone,
        first_name: firstName,
        last_name: '',
      },
    ],
  }) as unknown as { user_ids: number[] };

  const uid = (result.user_ids || [])[0];
  if (uid) {
    try {
      return await c.invoke({ _: 'getUser', user_id: uid }) as unknown as TdUser;
    } catch {
      return null;
    }
  }
  return null;
}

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
  }) as { _: string; id: number };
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
    connection_id: '0',
  });
}

export async function getContacts(): Promise<TdUser[]> {
  const c = getClient();
  const result = await c.invoke({ _: 'getContacts' }) as { user_ids: number[] };
  const users: TdUser[] = [];
  for (const uid of (result.user_ids || []).slice(0, 50)) {
    try {
      const user = await c.invoke({ _: 'getUser', user_id: uid }) as unknown as TdUser;
      users.push(user);
    } catch {
      // ignore
    }
  }
  return users;
}

export async function logOut(): Promise<void> {
  const c = getClient();
  await c.invoke({ _: 'logOut' });
}

export function getUserDisplayName(user: TdUser): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  return parts.join(' ') || user.phone_number || `User ${user.id}`;
}
