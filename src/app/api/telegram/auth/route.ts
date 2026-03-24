import { NextRequest, NextResponse } from 'next/server';
import {
  getClient,
  sendPhoneNumber,
  sendCode,
  sendPassword,
  getAuthState,
  getMe,
  getUserDisplayName,
  logOut,
  resendCode,
  getCodeInfo,
} from '@/lib/telegram-client';

export async function GET(): Promise<NextResponse> {
  try {
    getClient();
    const state = await getAuthState();
    if (state === 'authorizationStateReady') {
      try {
        const me = await getMe();
        return NextResponse.json({
          success: true,
          data: {
            isAuthenticated: true,
            userId: me.id,
            firstName: me.first_name,
            lastName: me.last_name,
            phoneNumber: me.phone_number,
            displayName: getUserDisplayName(me),
          },
        });
      } catch {
        return NextResponse.json({ success: true, data: { isAuthenticated: false } });
      }
    } else if (state === 'authorizationStateWaitCode') {
      const codeInfo = await getCodeInfo();
      return NextResponse.json({
        success: true,
        data: { isAuthenticated: false, authState: state, ...codeInfo },
      });
    } else {
      return NextResponse.json({ success: true, data: { isAuthenticated: false, authState: state } });
    }
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json() as {
      action: string;
      phone?: string;
      code?: string;
      password?: string;
    };
    const { action } = body;

    if (action === 'send_phone') {
      const { phone } = body;
      if (!phone) return NextResponse.json({ success: false, error: 'Phone number required' }, { status: 400 });
      getClient();
      await sendPhoneNumber(phone);
      // After sending phone, read the code_info to tell the client where the code was sent
      const codeInfo = await getCodeInfo();
      return NextResponse.json({ success: true, data: { message: 'Code sent', ...codeInfo } });
    }

    if (action === 'resend_code') {
      const codeInfo = await resendCode();
      return NextResponse.json({ success: true, data: codeInfo });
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
