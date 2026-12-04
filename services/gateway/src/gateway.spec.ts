import { BadGatewayException, GatewayTimeoutException, HttpException, NotFoundException } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { of, throwError, TimeoutError } from 'rxjs';
import { PATTERNS } from '@lightsync/contracts';
import type { ClassSession, SessionView } from '@lightsync/contracts';
import { sessionsToCsv } from './csv';
import { applyOverrides, defaultPlanDate, PlanOrchestrator } from './plan.orchestrator';
import { endpoint, rpc, toHttpError } from './rpc';

describe('rpc helpers', () => {
  it('reads service endpoints from the environment', () => {
    expect(endpoint('outage', {})).toEqual({ host: '127.0.0.1', port: 4101 });
    expect(endpoint('research', { RESEARCH_HOST: 'research.railway.internal', RESEARCH_PORT: '5000' })).toEqual({
      host: 'research.railway.internal',
      port: 5000,
    });
  });

  it('maps microservice errors to HTTP errors', () => {
    const notFound = toHttpError({ status: 404, message: 'Адресу не знайдено' });
    expect(notFound.getStatus()).toBe(404);
    expect(notFound.message).toBe('Адресу не знайдено');
    expect(toHttpError(new TimeoutError())).toBeInstanceOf(GatewayTimeoutException);
    expect(toHttpError({ status: 'error', message: 'Internal server error' })).toBeInstanceOf(BadGatewayException);
    expect(toHttpError(new Error('ECONNREFUSED'))).toBeInstanceOf(BadGatewayException);
    const http = new NotFoundException();
    expect(toHttpError(http)).toBe(http);
  });

  it('returns the reply or throws an HTTP error', async () => {
    const ok = { send: jest.fn(() => of(42)) } as unknown as ClientProxy;
    await expect(rpc(ok, 'x', undefined)).resolves.toBe(42);
    expect((ok.send as jest.Mock).mock.calls[0]).toEqual(['x', {}]);
    const failing = { send: jest.fn(() => throwError(() => ({ status: 400, message: 'bad' }))) } as unknown as ClientProxy;
    await expect(rpc(failing, 'x', {})).rejects.toBeInstanceOf(HttpException);
  });
});

describe('plan orchestration helpers', () => {
  it('picks today before 15:00 on study days and the next study day otherwise', () => {
    expect(defaultPlanDate(new Date('2026-12-07T08:00:00Z'))).toBe('2026-12-07'); // Mon 10:00 Kyiv
    expect(defaultPlanDate(new Date('2026-12-07T14:00:00Z'))).toBe('2026-12-08'); // Mon 16:00 Kyiv
    expect(defaultPlanDate(new Date('2026-12-05T08:00:00Z'))).toBe('2026-12-07'); // Saturday
  });

  it('applies online/offline overrides by class id', () => {
    const classes = [{ id: 'a', format: 'online' }, { id: 'b', format: 'offline' }] as ClassSession[];
    expect(applyOverrides(classes)).toBe(classes);
    expect(applyOverrides(classes, { a: 'offline', b: 'remote' as never }).map((c) => c.format)).toEqual(['offline', 'offline']);
  });

  it('composes a plan from the outage, schedule and planner services', async () => {
    const outage = {
      send: jest.fn((pattern: string, payload: { id?: string; queue?: string }) => {
        if (pattern === PATTERNS.outage.getAddress) {
          return of(payload.id === 'home' ? { id: 'home', queue: '1.1', lat: 1, lng: 2 } : { id: 'campus', queue: '2.1', lat: 3, lng: 4 });
        }
        if (pattern === PATTERNS.outage.queueDay) return of([{ queue: payload.queue, start: '10:00', end: '14:00' }]);
        return of([]);
      }),
    } as unknown as ClientProxy;
    const schedule = {
      send: jest.fn((pattern: string) =>
        of(pattern === PATTERNS.schedule.group ? { id: 'g', name: 'ПЗІП-11', campusAddressId: 'campus' } : [{ id: 'c1', format: 'online' }]),
      ),
    } as unknown as ClientProxy;
    const planner = { send: jest.fn((_p: string, input: unknown) => of({ input, conflicts: [], classes: [] })) } as unknown as ClientProxy;

    const result = (await new PlanOrchestrator(outage, schedule, planner).plan({
      date: '2026-12-07',
      homeAddressId: 'home',
      groupId: 'g',
      formatOverrides: { c1: 'offline' },
    })) as unknown as { input: Record<string, unknown>; context: { campus: { id: string } } };

    expect(result.context.campus.id).toBe('campus');
    expect(result.input).toMatchObject({ groupName: 'ПЗІП-11', homeQueue: '1.1', campusQueue: '2.1', home: { lat: 1, lng: 2 } });
    expect((result.input.classes as ClassSession[])[0].format).toBe('offline');
  });

  it('rejects invalid dates', async () => {
    const dummy = { send: jest.fn() } as unknown as ClientProxy;
    await expect(new PlanOrchestrator(dummy, dummy, dummy).plan({ date: '2026-02-31', homeAddressId: 'a', groupId: 'b' })).rejects.toThrow(
      'Некоректна дата',
    );
    await expect(new PlanOrchestrator(dummy, dummy, dummy).week({ from: 'x', homeAddressId: 'a', groupId: 'b' })).rejects.toThrow('Некоректна дата');
  });
});

describe('sessionsToCsv', () => {
  it('writes a semicolon CSV with BOM and quotes special characters', () => {
    const csv = sessionsToCsv([
      {
        participant: 'Учасник 1',
        scenario: 'signal',
        device: 'mobile',
        status: 'finished',
        excluded: false,
        createdAt: '2026-12-05T09:00:00.000Z',
        metrics: { timeToSetupSec: 30, timeToSignalSec: 41, timeToPlanSec: 50, totalSec: 120, addressSearches: 1, conflictsOpened: 1, actionsChecked: 2 },
        observation: { identifiedClass: true, identifiedTime: true, namedAction: true, neededHelp: false, quote: 'Сказав "до 9:30"; ок', usability: '', notes: '' },
        success: true,
      } as unknown as SessionView,
    ]);
    expect(csv.startsWith('﻿Учасник;Сценарій')).toBe(true);
    expect(csv).toContain('Учасник 1;signal;mobile;finished;ні;2026-12-05T09:00:00.000Z;30;41;50;120;1;1;2;так;так;так;ні;так;"Сказав ""до 9:30""; ок";;');
  });
});
