import { NextRequest, NextResponse } from 'next/server';
import { getContacts, searchContacts, importContactByPhone, getUserDisplayName } from '@/lib/telegram-client';

function mapUser(user: Awaited<ReturnType<typeof getContacts>>[number]) {
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    phoneNumber: user.phone_number,
    displayName: getUserDisplayName(user),
  };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');
    if (query) {
      const users = await searchContacts(query);
      return NextResponse.json({ success: true, data: users.map(mapUser) });
    }
    const contacts = await getContacts();
    return NextResponse.json({ success: true, data: contacts.map(mapUser) });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json() as { phone: string; firstName?: string };
    const { phone, firstName = 'Contact' } = body;
    if (!phone) return NextResponse.json({ success: false, error: 'Phone required' }, { status: 400 });
    const user = await importContactByPhone(phone, firstName);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User with this phone not found on Telegram' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: mapUser(user) });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
