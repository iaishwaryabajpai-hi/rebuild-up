import { NextResponse } from 'next/server';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

async function proxy(request: Request, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/');
  const allowed = {
    GET: /^(me|[a-f0-9-]{36}\/messages)$/,
    PUT: /^(me\/basic|[a-f0-9-]{36}\/(call-request|preparation))$/,
    POST: /^(me\/(submit|payment(\/confirm)?)|[a-f0-9-]{36}\/messages)$/,
  }[request.method];
  if (!allowed?.test(path)) return new NextResponse(null, { status: 404 });

  try {
    const target = new URL(`${API_BASE}/care-requests/${path}`);
    const channel = new URL(request.url).searchParams.get('channel');
    if (path.endsWith('/messages') && channel) target.searchParams.set('channel', channel);
    const response = await fetch(target, {
      method: request.method,
      headers: { Authorization: request.headers.get('Authorization') || '', 'Content-Type': 'application/json' },
      body: request.method === 'GET' ? undefined : await request.text(),
      cache: 'no-store',
    });
    return NextResponse.json(await response.json(), { status: response.status, headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ message: 'Care services are temporarily unavailable.' }, { status: 503 });
  }
}

export { proxy as GET, proxy as PUT, proxy as POST };
