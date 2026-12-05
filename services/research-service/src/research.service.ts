import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { EMPTY_OBSERVATION } from '@lightsync/contracts';
import type { CreateSessionBody, ResearchSession, ResearchSummary, SessionView } from '@lightsync/contracts';
import { SESSION_REPOSITORY } from './repository';
import type { SessionRepository } from './repository';
import {
  cleanParticipant,
  MAX_EVENTS_PER_SESSION,
  mergeObservation,
  ResearchError,
  sanitizeAnswers,
  sanitizeEvents,
  summarize,
  toView,
} from './research.model';

export const REQUIRED_SHARE = 'RESEARCH_REQUIRED_SHARE';

@Injectable()
export class ResearchService {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly repo: SessionRepository,
    @Inject(REQUIRED_SHARE) private readonly requiredShare: number,
  ) {}

  get storage(): SessionRepository['kind'] {
    return this.repo.kind;
  }

  async create(body: CreateSessionBody, now: Date = new Date()): Promise<SessionView> {
    const scenario = body?.scenario ?? 'signal';
    if (scenario !== 'signal' && scenario !== 'baseline') throw new ResearchError(400, 'Невідомий сценарій');
    const device = body?.device && ['mobile', 'desktop', 'unknown'].includes(body.device) ? body.device : 'unknown';
    const session: ResearchSession = {
      id: randomUUID(),
      participant: cleanParticipant(body?.participant),
      scenario,
      device,
      status: 'active',
      excluded: false,
      createdAt: now.toISOString(),
      finishedAt: null,
      events: [],
      observation: { ...EMPTY_OBSERVATION },
      answers: null,
    };
    await this.repo.insert(session);
    return toView(session);
  }

  async list(): Promise<SessionView[]> {
    return (await this.repo.list()).map(toView);
  }

  async get(id: string): Promise<SessionView> {
    return toView(await this.require(id));
  }

  async appendEvents(id: string, rawEvents: unknown): Promise<{ accepted: number }> {
    const events = sanitizeEvents(rawEvents);
    const session = await this.require(id);
    if (session.events.length + events.length > MAX_EVENTS_PER_SESSION) {
      throw new ResearchError(409, 'Сесія вже має забагато подій');
    }
    if (events.length > 0) await this.repo.appendEvents(id, events);
    return { accepted: events.length };
  }

  async observe(id: string, patch: unknown): Promise<SessionView> {
    const session = await this.require(id);
    session.observation = mergeObservation(session.observation, patch);
    await this.repo.save(session);
    return toView(session);
  }

  /** The participant's own answers at the end of an unmoderated test; this also finishes the session. */
  async answer(id: string, body: unknown, now: Date = new Date()): Promise<SessionView> {
    const answers = sanitizeAnswers(body, now);
    const session = await this.require(id);
    session.answers = answers;
    if (session.status !== 'finished') {
      session.status = 'finished';
      session.finishedAt = now.toISOString();
    }
    // Nobody can give hints in an unmoderated test.
    if (session.observation.neededHelp === null) session.observation = { ...session.observation, neededHelp: false };
    await this.repo.save(session);
    return toView(session);
  }

  async finish(id: string, now: Date = new Date()): Promise<SessionView> {
    const session = await this.require(id);
    if (session.status !== 'finished') {
      session.status = 'finished';
      session.finishedAt = now.toISOString();
      await this.repo.save(session);
    }
    return toView(session);
  }

  async exclude(id: string, excluded: boolean): Promise<SessionView> {
    if (typeof excluded !== 'boolean') throw new ResearchError(400, 'Поле excluded має бути так/ні');
    const session = await this.require(id);
    session.excluded = excluded;
    await this.repo.save(session);
    return toView(session);
  }

  async summary(): Promise<ResearchSummary> {
    return summarize(await this.repo.list(), this.requiredShare);
  }

  private async require(id: string): Promise<ResearchSession> {
    const session = typeof id === 'string' && id.length <= 64 ? await this.repo.get(id) : null;
    if (!session) throw new ResearchError(404, 'Сесію не знайдено');
    return session;
  }
}
