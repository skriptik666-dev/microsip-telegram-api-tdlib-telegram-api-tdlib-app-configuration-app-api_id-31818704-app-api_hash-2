export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  phone_number?: string;
  status?: string;
  profile_photo?: string;
}

export interface CallRecord {
  id: string;
  userId: number;
  userName: string;
  phone?: string;
  direction: 'incoming' | 'outgoing' | 'missed';
  duration?: number; // seconds
  timestamp: number;
}

export type CallState =
  | 'idle'
  | 'requesting_code'
  | 'awaiting_code'
  | 'awaiting_password'
  | 'authenticated'
  | 'dialing'
  | 'ringing'
  | 'in_call'
  | 'ending'
  | 'error';

export interface ActiveCall {
  callId: number;
  userId: number;
  userName: string;
  direction: 'incoming' | 'outgoing';
  startTime?: number;
  state: 'pending' | 'exchanging_keys' | 'ready' | 'hanging_up' | 'ended' | 'error' | 'declined';
  isVideo?: boolean;
}

export interface TelegramSession {
  isAuthenticated: boolean;
  phoneNumber?: string;
  userId?: number;
  firstName?: string;
  lastName?: string;
  username?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
