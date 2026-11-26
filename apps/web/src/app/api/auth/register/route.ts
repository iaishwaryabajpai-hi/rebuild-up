import { NextResponse } from 'next/server';

export function POST() {
  return NextResponse.json({ message: 'Patient sign-in is disabled on this website.' }, { status: 410 });
}
