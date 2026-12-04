import type { Pool } from 'pg';
import type { ResearchEvent, ResearchSession } from '@lightsync/contracts';

export const SESSION_REPOSITORY = 'SESSION_REPOSITORY';

export interface SessionRepository {
  readonly kind: 'memory' | 'postgres';
  insert(session: ResearchSession): Promise<void>;
  get(id: string): Promise<ResearchSession | null>;
  list(): Promise<ResearchSession[]>;
  save(session: ResearchSession): Promise<void>;
  /** Appends atomically, so events sent by two tabs at once are not lost. */
  appendEvents(id: string, events: ResearchEvent[]): Promise<ResearchSession | null>;
}

const clone = <T>(value: T): T => structuredClone(value);

export class MemorySessionRepository implements SessionRepository {
  readonly kind = 'memory' as const;
  private readonly sessions = new Map<string, ResearchSession>();

  async insert(session: ResearchSession): Promise<void> {
    this.sessions.set(session.id, clone(session));
  }

  async get(id: string): Promise<ResearchSession | null> {
    const session = this.sessions.get(id);
    return session ? clone(session) : null;
  }

  async list(): Promise<ResearchSession[]> {
    return [...this.sessions.values()].map(clone).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async save(session: ResearchSession): Promise<void> {
    if (this.sessions.has(session.id)) this.sessions.set(session.id, clone(session));
  }

  async appendEvents(id: string, events: ResearchEvent[]): Promise<ResearchSession | null> {
    const session = this.sessions.get(id);
    if (!session) return null;
    session.events.push(...clone(events));
    return clone(session);
  }
}

export class PgSessionRepository implements SessionRepository {
  readonly kind = 'postgres' as const;

  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    await this.pool.query(
      `CREATE TABLE IF NOT EXISTS research_sessions (
         id text PRIMARY KEY,
         created_at timestamptz NOT NULL DEFAULT now(),
         data jsonb NOT NULL
       )`,
    );
  }

  async insert(session: ResearchSession): Promise<void> {
    await this.pool.query('INSERT INTO research_sessions (id, created_at, data) VALUES ($1, $2, $3::jsonb)', [
      session.id,
      session.createdAt,
      JSON.stringify(session),
    ]);
  }

  async get(id: string): Promise<ResearchSession | null> {
    const { rows } = await this.pool.query<{ data: ResearchSession }>('SELECT data FROM research_sessions WHERE id = $1', [id]);
    return rows[0]?.data ?? null;
  }

  async list(): Promise<ResearchSession[]> {
    const { rows } = await this.pool.query<{ data: ResearchSession }>('SELECT data FROM research_sessions ORDER BY created_at DESC');
    return rows.map((r) => r.data);
  }

  async save(session: ResearchSession): Promise<void> {
    await this.pool.query('UPDATE research_sessions SET data = $2::jsonb WHERE id = $1', [session.id, JSON.stringify(session)]);
  }

  async appendEvents(id: string, events: ResearchEvent[]): Promise<ResearchSession | null> {
    const { rows } = await this.pool.query<{ data: ResearchSession }>(
      `UPDATE research_sessions
          SET data = jsonb_set(data, '{events}', (data->'events') || $2::jsonb)
        WHERE id = $1
    RETURNING data`,
      [id, JSON.stringify(events)],
    );
    return rows[0]?.data ?? null;
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
