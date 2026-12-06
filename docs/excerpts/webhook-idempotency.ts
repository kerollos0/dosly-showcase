/**
 * Pattern: webhooks you can safely receive twice.
 * Simplified illustration, rewritten for this page (not a production file).
 *
 * Providers resend an event if you answer slowly or fail. So: verify the signature, store the
 * event under its unique id, answer 200 straight away, and do the real work in a queue.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

interface EventStore {
  /** Returns false when this id was already stored (unique constraint hit). */
  insertIfNew(id: string, raw: string): Promise<boolean>;
}
interface Queue {
  /** With a job id, a second add of the same id is ignored by the queue. */
  add(name: string, data: { eventId: string }, opts: { jobId: string }): Promise<void>;
}

function validSignature(rawBody: string, header: string | undefined, secret: string): boolean {
  if (!header) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(header.replace(/^sha256=/, ''), 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && timingSafeEqual(a, b); // constant time
}

export async function receive(
  req: { rawBody: string; signature?: string; eventId: string },
  deps: { secret: string; store: EventStore; queue: Queue }
): Promise<{ status: 200 | 401 }> {
  if (!validSignature(req.rawBody, req.signature, deps.secret)) return { status: 401 };

  const isNew = await deps.store.insertIfNew(req.eventId, req.rawBody);
  if (isNew) await deps.queue.add('process-event', { eventId: req.eventId }, { jobId: req.eventId });

  return { status: 200 }; // duplicates are acknowledged too, so the provider stops resending
}

/** Message status only moves forward, even when events arrive out of order. */
const ORDER = ['sent', 'delivered', 'read'] as const;
export function advance(current: (typeof ORDER)[number], incoming: (typeof ORDER)[number]) {
  return ORDER.indexOf(incoming) > ORDER.indexOf(current) ? incoming : current;
}
