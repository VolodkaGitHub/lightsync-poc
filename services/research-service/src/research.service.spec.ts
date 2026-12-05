import { RpcException } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import { createRepository } from './app.module';
import { MemorySessionRepository, SESSION_REPOSITORY } from './repository';
import { ResearchController } from './research.controller';
import { MAX_EVENTS_PER_SESSION } from './research.model';
import { REQUIRED_SHARE, ResearchService } from './research.service';

const NOW = new Date('2026-12-05T09:00:00Z');

describe('ResearchService', () => {
  let service: ResearchService;
  let controller: ResearchController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ResearchController],
      providers: [
        ResearchService,
        { provide: SESSION_REPOSITORY, useValue: new MemorySessionRepository() },
        { provide: REQUIRED_SHARE, useValue: 0.75 },
      ],
    }).compile();
    service = moduleRef.get(ResearchService);
    controller = moduleRef.get(ResearchController);
  });

  it('runs a full session: create, events, observation, finish', async () => {
    const created = await service.create({ participant: 'Учасник 1', device: 'mobile' }, NOW);
    expect(created).toMatchObject({ participant: 'Учасник 1', scenario: 'signal', status: 'active', success: null });

    await service.appendEvents(created.id, [
      { type: 'session_started', at: '2026-12-05T09:00:00Z' },
      { type: 'signal_viewed', at: '2026-12-05T09:00:42Z' },
    ]);
    await service.observe(created.id, { identifiedClass: true, namedAction: true, neededHelp: false, quote: 'Заряджу ноут до 9:30' });
    const finished = await service.finish(created.id, new Date('2026-12-05T09:05:00Z'));

    expect(finished.status).toBe('finished');
    expect(finished.success).toBe(true);
    expect(finished.metrics.timeToSignalSec).toBe(42);
    expect((await service.finish(created.id)).finishedAt).toBe('2026-12-05T09:05:00.000Z');
    expect(await service.list()).toHaveLength(1);
  });

  it('stores participant answers from an unmoderated test and finishes the session', async () => {
    const s = await service.create({ participant: 'Учасник 3' }, NOW);
    const answered = await service.answer(
      s.id,
      { affectedClass: 'лабораторна о 10:05', outageTime: '10-14', action: 'заряджу ноутбук до 9:30', usefulness: 4 },
      new Date('2026-12-05T09:07:00Z'),
    );
    expect(answered).toMatchObject({ status: 'finished', finishedAt: '2026-12-05T09:07:00.000Z' });
    expect(answered.answers).toMatchObject({ affectedClass: 'лабораторна о 10:05', usefulness: 4 });
    expect(answered.observation.neededHelp).toBe(false);
    expect(answered.success).toBeNull();
    await expect(service.answer(s.id, {})).rejects.toMatchObject({ status: 400 });
    expect((await controller.answer({ id: s.id, answers: { action: 'так' } })).answers?.action).toBe('так');
  });

  it('excludes pilot runs from the summary', async () => {
    const pilot = await service.create({ participant: 'Пілот' }, NOW);
    await service.observe(pilot.id, { identifiedClass: true, namedAction: true, neededHelp: false });
    expect((await service.summary()).evaluated).toBe(1);
    await service.exclude(pilot.id, true);
    expect((await service.summary()).evaluated).toBe(0);
    await expect(service.exclude(pilot.id, 'yes' as never)).rejects.toThrow('так/ні');
  });

  it('rejects unknown sessions, scenarios and too many events', async () => {
    await expect(service.get('missing')).rejects.toMatchObject({ status: 404 });
    await expect(service.create({ participant: 'A', scenario: 'other' as never })).rejects.toMatchObject({ status: 400 });
    const s = await service.create({ participant: 'B', scenario: 'baseline', device: 'tv' as never }, NOW);
    expect(s.device).toBe('unknown');
    const batch = Array.from({ length: 200 }, () => ({ type: 'plan_viewed', at: '2026-12-05T09:01:00Z' }));
    for (let i = 0; i < MAX_EVENTS_PER_SESSION / 200; i++) await service.appendEvents(s.id, batch);
    await expect(service.appendEvents(s.id, batch)).rejects.toMatchObject({ status: 409 });
    expect(await service.appendEvents(s.id, [])).toEqual({ accepted: 0 });
  });

  it('maps errors to RPC errors in the controller', async () => {
    expect(controller.health()).toEqual({ service: 'research-service', status: 'ok', storage: 'memory' });
    const s = await controller.create({ participant: 'Учасник 2' });
    expect((await controller.get({ id: s.id })).id).toBe(s.id);
    expect(await controller.appendEvents({ id: s.id, events: [{ type: 'plan_viewed', at: '2026-12-05T09:01:00Z' }] })).toEqual({ accepted: 1 });
    expect((await controller.observe({ id: s.id, observation: { notes: 'ok' } })).observation.notes).toBe('ok');
    expect((await controller.finish({ id: s.id })).status).toBe('finished');
    expect((await controller.exclude({ id: s.id, excluded: true })).excluded).toBe(true);
    expect((await controller.list()).length).toBe(1);
    expect((await controller.summary()).sessions).toBe(0);
    await expect(controller.get({ id: 'nope' })).rejects.toBeInstanceOf(RpcException);
  });
});

describe('createRepository', () => {
  it('uses memory storage without DATABASE_URL', async () => {
    expect((await createRepository({})).kind).toBe('memory');
  });
});
