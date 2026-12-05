import { randomUUID } from 'crypto';
import { Pool } from 'pg';
import { EMPTY_OBSERVATION } from '@lightsync/contracts';
import type { ResearchSession } from '@lightsync/contracts';
import { PgSessionRepository } from './repository';

// Runs against a real PostgreSQL when TEST_DATABASE_URL is set (CI provides one).
const url = process.env.TEST_DATABASE_URL;
const describeDb = url ? describe : describe.skip;

describeDb('PgSessionRepository (PostgreSQL)', () => {
  let repo: PgSessionRepository;

  beforeAll(async () => {
    repo = new PgSessionRepository(new Pool({ connectionString: url }));
    await repo.init();
  });

  afterAll(async () => {
    await repo?.close();
  });

  it('stores, updates and lists sessions with atomic event appends', async () => {
    const session: ResearchSession = {
      id: randomUUID(),
      participant: 'Учасник БД',
      scenario: 'signal',
      device: 'desktop',
      status: 'active',
      excluded: false,
      createdAt: new Date().toISOString(),
      finishedAt: null,
      events: [],
      observation: { ...EMPTY_OBSERVATION },
      answers: null,
    };
    await repo.insert(session);
    await Promise.all([
      repo.appendEvents(session.id, [{ type: 'session_started', at: new Date().toISOString() }]),
      repo.appendEvents(session.id, [{ type: 'signal_viewed', at: new Date().toISOString() }]),
    ]);
    const stored = await repo.get(session.id);
    expect(stored?.events).toHaveLength(2);

    await repo.save({ ...stored!, excluded: true });
    expect((await repo.get(session.id))?.excluded).toBe(true);
    expect((await repo.list()).some((s) => s.id === session.id)).toBe(true);
    expect(await repo.appendEvents(randomUUID(), [])).toBeNull();
    expect(await repo.get('missing')).toBeNull();
  });
});
