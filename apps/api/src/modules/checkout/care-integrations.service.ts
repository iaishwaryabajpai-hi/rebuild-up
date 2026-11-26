import { Injectable, Logger, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createConnection } from 'node:net';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { PrismaService } from '../../common/prisma/prisma.service';

const HOUR = 60 * 60_000;
const appointmentText = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});

@Injectable()
export class CareIntegrations implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CareIntegrations.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    if (!process.env.RESEND_API_KEY && !process.env.TWILIO_ACCOUNT_SID) return;
    this.timer = setInterval(() => void this.sendReminders(), 60_000);
    this.timer.unref();
    void this.sendReminders();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async scanDocument(data: Buffer) {
    const host = process.env.CARE_CLAMAV_HOST;
    if (!host) throw new ServiceUnavailableException('Document scanning is not configured.');
    return new Promise<boolean>((resolve, reject) => {
      const socket = createConnection({ host, port: Number(process.env.CARE_CLAMAV_PORT || 3310) });
      let response = '';
      const unavailable = () => {
        socket.destroy();
        reject(new ServiceUnavailableException('Document scanning is temporarily unavailable.'));
      };
      socket.setTimeout(12000, unavailable);
      socket.on('error', unavailable);
      socket.on('connect', () => {
        const size = Buffer.alloc(4);
        size.writeUInt32BE(data.length);
        socket.write(Buffer.concat([Buffer.from('zINSTREAM\0'), size, data, Buffer.alloc(4)]));
      });
      socket.on('data', chunk => {
        response += chunk.toString('utf8');
        if (response.length > 1024) unavailable();
        if (response.includes('\0')) {
          socket.destroy();
          if (response.trim().replace(/\0$/, '').endsWith(' OK')) resolve(true);
          else if (response.includes(' FOUND')) resolve(false);
          else unavailable();
        }
      });
      socket.on('end', unavailable);
    });
  }

  private documentKey() {
    const key = Buffer.from(process.env.CARE_DOCUMENT_KEY || '', 'base64');
    if (key.length !== 32) throw new ServiceUnavailableException('Encrypted document storage is not configured.');
    return key;
  }

  seal(file: Buffer, id: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.documentKey(), iv);
    cipher.setAAD(Buffer.from(id));
    const encrypted = Buffer.concat([cipher.update(file), cipher.final()]);
    return { iv, encrypted, tag: cipher.getAuthTag() };
  }

  unseal(file: { id: string; iv: Buffer; encrypted: Buffer; tag: Buffer }) {
    const decipher = createDecipheriv('aes-256-gcm', this.documentKey(), file.iv);
    decipher.setAAD(Buffer.from(file.id));
    decipher.setAuthTag(file.tag);
    return Buffer.concat([decipher.update(file.encrypted), decipher.final()]);
  }

  private async daily(path: string, body?: object) {
    const key = process.env.DAILY_API_KEY || process.env.VIDEO_PROVIDER_KEY;
    if (!key) throw new ServiceUnavailableException('Automatic video rooms are not configured.');
    return fetch(`https://api.daily.co/v1/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    }).catch(() => { throw new ServiceUnavailableException('The video service is temporarily unavailable.'); });
  }

  async createVideoRoom(requestId: string, time: Date) {
    const name = `care-${requestId.replaceAll('-', '')}-${Math.floor(time.getTime() / 1000)}`;
    const nbf = Math.floor((time.getTime() - 15 * 60_000) / 1000);
    const exp = Math.floor((time.getTime() + HOUR) / 1000);
    let response = await this.daily(`rooms/${name}`);
    if (response.status === 404) {
      response = await this.daily('rooms', { name, privacy: 'private', properties: { nbf, exp, eject_at_room_exp: true, enable_prejoin_ui: true } });
      if (response.status === 400 || response.status === 409) response = await this.daily(`rooms/${name}`);
    }
    if (!response.ok) throw new ServiceUnavailableException('The video room could not be created.');
    const room = await response.json() as { name?: string; url?: string; privacy?: string };
    if (room.name !== name || room.privacy !== 'private' || !room.url?.startsWith('https://')) {
      throw new ServiceUnavailableException('The video provider returned an unexpected room.');
    }
    return { name, url: room.url };
  }

  async videoAccess(room: string, baseUrl: string, time: Date, userId: string, owner: boolean) {
    if (Date.now() < time.getTime() - 15 * 60_000 || Date.now() >= time.getTime() + HOUR) {
      throw new ServiceUnavailableException('The video room opens 15 minutes before the call.');
    }
    const response = await this.daily('meeting-tokens', {
      properties: { room_name: room, user_id: userId, is_owner: owner, exp: Math.floor((time.getTime() + HOUR) / 1000), eject_at_token_exp: true },
    });
    if (!response.ok) throw new ServiceUnavailableException('Video access is temporarily unavailable.');
    const { token } = await response.json() as { token?: string };
    if (!token) throw new ServiceUnavailableException('Video access is temporarily unavailable.');
    const url = new URL(baseUrl);
    url.searchParams.set('t', token);
    return url.href;
  }

  private async sendReminders() {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const requests = await this.prisma.careRequest.findMany({
        where: { submittedAt: { not: null }, scheduledAt: { gt: now, lte: new Date(now.getTime() + 24 * HOUR) }, OR: [{ remindEmail: true }, { remindSms: true }] },
        select: {
          id: true, patientId: true, scheduledAt: true, remindEmail: true, remindSms: true,
          patient: { select: { email: true, profile: { select: { phone: true } } } },
        },
      });
      for (const request of requests) {
        if (!request.scheduledAt) continue;
        const until = request.scheduledAt.getTime() - now.getTime();
        const window = until <= HOUR ? '1h' : '24h';
        if (until < 5 * 60_000) continue;
        const body = `Rebuild Up reminder: Your appointment is on ${appointmentText.format(request.scheduledAt)} IST. Sign in to My care for details.`;
        const key = `care-${request.id}-${request.scheduledAt.toISOString()}-${window}`;
        if (request.remindEmail && process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
          await this.deliver(request.patientId, 'EMAIL', key, body, request.patient.email);
        }
        const rawPhone = request.patient.profile?.phone?.replace(/[ ()-]/g, '') || '';
        if (request.remindSms && /^\+[1-9]\d{7,14}$/.test(rawPhone) && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_MESSAGING_SERVICE_SID) {
          await this.deliver(request.patientId, 'SMS', key, body, rawPhone);
        }
      }
    } catch {
      this.logger.warn('Appointment reminder scan failed.');
    } finally {
      this.running = false;
    }
  }

  private async deliver(userId: string, channel: 'EMAIL' | 'SMS', key: string, body: string, to: string) {
    const idempotencyKey = `${key}-${channel}`;
    let id: string;
    try {
      ({ id } = await this.prisma.notificationEvent.create({
        data: { userId, channel, body, idempotencyKey, templateId: 'care-appointment-reminder', status: 'SENDING' },
        select: { id: true },
      }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return;
      throw error;
    }
    const account = process.env.TWILIO_ACCOUNT_SID || '';
    const template = process.env.TWILIO_REMINDER_CONTENT_SID;
    const form = new URLSearchParams({
      To: to, MessagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID || '',
      ...(template ? { ContentSid: template, ContentVariables: JSON.stringify({ '1': body }) } : { Body: body }),
    });
    const response = await (channel === 'EMAIL'
      ? fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject: 'Rebuild Up appointment reminder', text: body }), signal: AbortSignal.timeout(10000),
      })
      : fetch(`https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`, {
        method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${account}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}` },
        body: form, signal: AbortSignal.timeout(10000),
      })).catch(() => null);
    const provider = response?.ok ? await response.json().catch(() => null) as { id?: string; sid?: string } | null : null;
    await this.prisma.notificationEvent.update({
      where: { id },
      data: provider ? { status: 'SENT', sentAt: new Date(), providerRef: provider.id || provider.sid }
        : { status: 'FAILED', errorMessage: response ? `Provider HTTP ${response.status}` : 'Provider response unavailable' },
    });
  }
}
