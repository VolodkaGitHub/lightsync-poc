import { createServer } from 'net';
import type { INestApplication, INestMicroservice } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule as OutageModule } from '@lightsync/outage-service';
import { AppModule as PlannerModule } from '@lightsync/planner-service';
import { AppModule as ResearchModule } from '@lightsync/research-service';
import { AppModule as ScheduleModule } from '@lightsync/schedule-service';
import type { PlanResponse, ResearchSummary, SessionView, WeekDaySummary } from '@lightsync/contracts';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/setup';

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
}

/**
 * End-to-end: HTTP request -> gateway -> TCP -> four real microservices.
 * The scenario is the one used in user tests: ПЗІП-11, Monday 2026-12-07, home queue 1.1.
 */
describe('Gateway + microservices (e2e)', () => {
  let app: INestApplication;
  const services: INestMicroservice[] = [];

  beforeAll(async () => {
    delete process.env.DATABASE_URL;
    const modules = { OUTAGE: OutageModule, SCHEDULE: ScheduleModule, PLANNER: PlannerModule, RESEARCH: ResearchModule };
    for (const [name, module] of Object.entries(modules)) {
      const port = await freePort();
      const ms = await NestFactory.createMicroservice(module, {
        transport: Transport.TCP,
        options: { host: '127.0.0.1', port },
        logger: false,
      });
      await ms.listen();
      services.push(ms);
      process.env[`${name}_HOST`] = '127.0.0.1';
      process.env[`${name}_PORT`] = String(port);
    }
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await Promise.all(services.map((s) => s.close()));
  });

  it('reports all services healthy', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.services.map((s: { service: string }) => s.service)).toEqual([
      'outage-service',
      'schedule-service',
      'planner-service',
      'research-service',
    ]);
  });

  it('searches addresses and returns 404 for unknown ones', async () => {
    const res = await request(app.getHttpServer()).get('/api/addresses').query({ query: 'Шевченка 120' }).expect(200);
    expect(res.body[0]).toMatchObject({ id: 'shevchenka-120', queue: '1.1' });
    const missing = await request(app.getHttpServer()).get('/api/addresses/nowhere').expect(404);
    expect(missing.body.message).toBe('Адресу не знайдено');
  });

  it('serves groups, timetables and outage schedules', async () => {
    expect((await request(app.getHttpServer()).get('/api/groups').expect(200)).body).toHaveLength(3);
    const day = await request(app.getHttpServer()).get('/api/groups/pzip-11/day').query({ date: '2026-12-07' }).expect(200);
    expect(day.body).toHaveLength(3);
    const outages = await request(app.getHttpServer()).get('/api/outages').query({ date: '2026-12-07' }).expect(200);
    expect(new Set(outages.body.windows.map((w: { queue: string }) => w.queue)).size).toBe(12);
    const queue = await request(app.getHttpServer()).get('/api/outages/1.1').query({ date: '2026-12-07' }).expect(200);
    expect(queue.body).toHaveLength(3);
    await request(app.getHttpServer()).get('/api/outages/9.9').query({ date: '2026-12-07' }).expect(400);
    await request(app.getHttpServer()).get('/api/groups/none').expect(404);
    expect((await request(app.getHttpServer()).get('/api/today').expect(200)).body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('builds the personal plan for the test scenario', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/plan')
      .send({ date: '2026-12-07', homeAddressId: 'shevchenka-120', groupId: 'pzip-11' })
      .expect(201);
    const plan = res.body as PlanResponse;
    expect(plan.context.home.queue).toBe('1.1');
    expect(plan.context.campus.id).toBe('lpnu-main');
    expect(plan.conflicts).toHaveLength(1);
    expect(plan.conflicts[0]).toMatchObject({ classStart: '10:05', severity: 'critical', windowStart: '10:00', windowEnd: '14:00' });
    expect(plan.signal?.body).toContain('Заряди ноутбук і павербанк до 09:30');
    expect(plan.nearbyPoints[0].id).toBe('pt-shevchenka');
  });

  it('respects online/offline overrides and simulated alerts', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/plan')
      .send({
        date: '2026-12-07',
        homeAddressId: 'shevchenka-120',
        groupId: 'pzip-11',
        formatOverrides: { 'pzip-11-2026-12-07-p4': 'online' },
        simulateAlert: true,
      })
      .expect(201);
    const plan = res.body as PlanResponse;
    expect(plan.conflicts.filter((c) => c.cause === 'outage')).toHaveLength(2);
    expect(plan.alerts).toHaveLength(1);
  });

  it('validates the plan request', async () => {
    const res = await request(app.getHttpServer()).post('/api/plan').send({ homeAddressId: 'shevchenka-120' }).expect(400);
    expect(JSON.stringify(res.body.message)).toContain('groupId');
    await request(app.getHttpServer()).post('/api/plan').send({ homeAddressId: 'x', groupId: 'pzip-11', date: '2026-12-07' }).expect(404);
  });

  it('summarizes the week', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/plan/week')
      .send({ from: '2026-12-09', homeAddressId: 'shevchenka-120', groupId: 'pzip-11' })
      .expect(201);
    const week = res.body as WeekDaySummary[];
    expect(week.map((d) => d.date)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    expect(week[0]).toMatchObject({ classes: 3, conflicts: 1, critical: 1 });
    expect(week[1].conflicts).toBe(0);
  });

  it('returns nearby places with power', async () => {
    const res = await request(app.getHttpServer()).get('/api/points').query({ lat: 49.8357, lng: 24.0144, limit: 3 }).expect(200);
    expect(res.body).toHaveLength(3);
    await request(app.getHttpServer()).get('/api/points').query({ lat: 'x', lng: 1 }).expect(400);
  });

  it('records a research session and exports it', async () => {
    const server = app.getHttpServer();
    const created = (await request(server).post('/api/research/sessions').send({ participant: 'Учасник 1', device: 'mobile' }).expect(201))
      .body as SessionView;
    await request(server)
      .post(`/api/research/sessions/${created.id}/events`)
      .send({
        events: [
          { type: 'session_started', at: '2026-12-05T09:00:00Z' },
          { type: 'signal_viewed', at: '2026-12-05T09:00:35Z' },
          { type: 'plan_viewed', at: '2026-12-05T09:00:50Z' },
        ],
      })
      .expect(201);
    await request(server)
      .patch(`/api/research/sessions/${created.id}/observation`)
      .send({ identifiedClass: true, identifiedTime: true, namedAction: true, neededHelp: false, quote: 'Лаба о 10:05, заряджу ноут до 9:30' })
      .expect(200);
    const finished = (await request(server).post(`/api/research/sessions/${created.id}/finish`).expect(201)).body as SessionView;
    expect(finished).toMatchObject({ status: 'finished', success: true });
    expect(finished.metrics.timeToSignalSec).toBe(35);

    const summary = (await request(server).get('/api/research/summary').expect(200)).body as ResearchSummary;
    expect(summary).toMatchObject({ sessions: 1, evaluated: 1, successes: 1, met: null });

    const csv = await request(server).get('/api/research/export.csv').expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain('Учасник 1');

    await request(server).patch(`/api/research/sessions/${created.id}/exclude`).send({ excluded: true }).expect(200);
    expect((await request(server).get('/api/research/sessions').expect(200)).body).toHaveLength(1);
    expect((await request(server).get(`/api/research/sessions/${created.id}`).expect(200)).body.excluded).toBe(true);
  });

  it('accepts participant answers in an unmoderated test', async () => {
    const server = app.getHttpServer();
    const s = (await request(server).post('/api/research/sessions').send({ participant: 'Учасник 2' }).expect(201)).body as SessionView;
    const res = await request(server)
      .post(`/api/research/sessions/${s.id}/answers`)
      .send({ affectedClass: 'Лабораторна о 10:05', outageTime: '10:00-14:00', action: 'Зарядити ноутбук до 9:30', difficulties: '', usefulness: 5 })
      .expect(201);
    const answered = res.body as SessionView;
    expect(answered).toMatchObject({ status: 'finished', answers: { affectedClass: 'Лабораторна о 10:05', usefulness: 5 } });
    expect(answered.observation.neededHelp).toBe(false);
    await request(server).post(`/api/research/sessions/${s.id}/answers`).send({ action: 'так', usefulness: 9 }).expect(400);
    await request(server).post(`/api/research/sessions/${s.id}/answers`).send({ difficulties: 'лише труднощі' }).expect(400);
    const csv = await request(server).get('/api/research/export.csv').expect(200);
    expect(csv.text).toContain('Зарядити ноутбук до 9:30');
  });

  it('rejects bad research input', async () => {
    const server = app.getHttpServer();
    await request(server).post('/api/research/sessions').send({ participant: '' }).expect(400);
    await request(server).get('/api/research/sessions/unknown').expect(404);
    await request(server).post('/api/research/sessions/unknown/events').send({ events: 'x' }).expect(400);
    await request(server).patch('/api/research/sessions/unknown/observation').send({ neededHelp: 'maybe' }).expect(400);
  });
});
