import { NextRequest, NextResponse } from 'next/server';
import { getClient, sendPhoneNumber, sendCode, sendPassword, getAuthState, getMe, getUserDisplayName, logOut } from '@/lib/telegram-client';

export async function GET(): Promise<NextResponse> {
  try {
    // Ensure client is initialized
    getClient();
    const state = await getAuthState();
    let session = null;
    if (state === 'authorizationStateReady') {
      try {
        const me = await getMe();
        session = {
          isAuthenticated: true,
          userId: me.id,
          firstName: me.first_name,
          lastName: me.last_name,
          phoneNumber: me.phone_number,
          displayName: getUserDisplayName(me),
        };
      } catch {
        session = { isAuthenticated: false };
      }
    } else {
      session = { isAuthenticated: false, authState: state };
    }
    return NextResponse.json({ success: true, data: session });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json() as { action: string; phone?: string; code?: string; password?: string };
    const { action } = body;

    if (action === 'send_phone') {
      const { phone } = body;
      if (!phone) return NextResponse.json({ success: false, error: 'Phone number required' }, { status: 400 });
      getClient(); // ensure initialized
      await sendPhoneNumber(phone);
      return NextResponse.json({ success: true, data: { message: 'Code sent' } });
    }

    if (action === 'send_code') {
      const { code } = body;
      if (!code) return NextResponse.json({ success: false, error: 'Code required' }, { status: 400 });
      await sendCode(code);
      const state = await getAuthState();
      return NextResponse.json({ success: true, data: { authState: state } });
    }

    if (action === 'send_password') {
      const { password } = body;
      if (!password) return NextResponse.json({ success: false, error: 'Password required' }, { status: 400 });
      await sendPassword(password);
      const state = await getAuthState();
      return NextResponse.json({ success: true, data: { authState: state } });
    }

    if (action === 'logout') {
      try {
        await logOut();
      } catch {
        // TDLib may throw if not logged in
      }
      return NextResponse.json({ success: true, data: { message: 'Logged out' } });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
