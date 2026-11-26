import { NextResponse } from 'next/server';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';
const id = '[a-f0-9-]{36}';
const maxUpload = 5 * 1024 * 1024 + 8192;
const methods: Record<string, RegExp> = {
  GET: new RegExp(`^${id}/(documents(/${id})?|refunds)$`),
  PUT: new RegExp(`^${id}/reminders$`),
  POST: new RegExp(`^${id}/(documents|video|orders/${id}/refund)$`),
};

async function proxy(request: Request, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/');
  if (!methods[request.method]?.test(path)) return new NextResponse(null, { status: 404 });
  const authorization = request.headers.get('authorization');
  if (!authorization) return NextResponse.json({ message: 'Sign in first.' }, { status: 401 });
  try {
    const upload = request.method === 'POST' && path.endsWith('/documents');
    let body: BodyInit | undefined;
    if (request.method !== 'GET') {
      if (upload) {
        const length = Number(request.headers.get('content-length'));
        if (!Number.isSafeInteger(length) || length <= 0 || length > maxUpload || !request.body) {
          return NextResponse.json({ message: 'Upload one file up to 5 MB.' }, { status: 413 });
        }
        const chunks: Uint8Array[] = [];
        let received = 0;
        const reader = request.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          received += value.byteLength;
          if (received > maxUpload) {
            await reader.cancel();
            return NextResponse.json({ message: 'Upload one file up to 5 MB.' }, { status: 413 });
          }
          chunks.push(value);
        }
        body = Buffer.concat(chunks);
      } else {
        body = await request.text();
      }
    }
    const upstream = await fetch(`${API_BASE}/care-operations/${path}`, {
      method: request.method,
      headers: { Authorization: authorization, 'Content-Type': request.headers.get('content-type') || 'application/json' },
      body,
      cache: 'no-store',
    });
    const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    for (const name of ['content-type', 'content-disposition']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ message: 'Care services are temporarily unavailable.' }, { status: 503 });
  }
}

export { proxy as GET, proxy as PUT, proxy as POST };
