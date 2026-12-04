import { Test } from '@nestjs/testing';
import { RpcException } from '@nestjs/microservices';
import { normalizeQuery } from './data/addresses';
import { OutageController } from './outage.controller';
import { InvalidInputError, OutageService } from './outage.service';

describe('OutageService', () => {
  const service = new OutageService();

  it('normalizes address queries', () => {
    expect(normalizeQuery('вул. Наукова, 7')).toBe('наукова 7');
    expect(normalizeQuery('  Просп.  Червоної   Калини ')).toBe('червоної калини');
  });

  it('finds addresses by street and house', () => {
    const results = service.searchAddresses('Наукова 7');
    expect(results[0].id).toBe('naukova-7');
    expect(results[0].queue).toBe('3.1');
    expect(service.searchAddresses('вул. Шевченка, 120')[0].id).toBe('shevchenka-120');
  });

  it('finds campus buildings by their note', () => {
    expect(service.searchAddresses('політехніка').map((a) => a.id)).toContain('lpnu-main');
  });

  it('returns nothing for too short or unknown queries', () => {
    expect(service.searchAddresses('н')).toEqual([]);
    expect(service.searchAddresses('Хрещатик 1')).toEqual([]);
  });

  it('limits the number of results', () => {
    expect(service.searchAddresses('вул', 2).length).toBeLessThanOrEqual(2);
    expect(service.searchAddresses('наукова', 1)).toHaveLength(1);
  });

  it('builds the outage day for all 12 queues', () => {
    const day = service.day('2026-12-07');
    expect(new Set(day.windows.map((w) => w.queue)).size).toBe(12);
    expect(day.publishedAt.startsWith('2026-12-06')).toBe(true);
  });

  it('validates queue and date', () => {
    expect(() => service.windowsFor('3.1', '07.12.2026')).toThrow(InvalidInputError);
    expect(() => service.windowsFor('8.1' as never, '2026-12-07')).toThrow(InvalidInputError);
    expect(() => service.day('2026-13-01')).toThrow(InvalidInputError);
  });

  it('simulates an air alert only on request', () => {
    expect(service.alerts('2026-12-07', false)).toEqual([]);
    expect(service.alerts('2026-12-07', true)[0]).toMatchObject({ start: '11:40', end: '12:25', simulated: true });
  });
});

describe('OutageController', () => {
  let controller: OutageController;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [OutageController],
      providers: [OutageService],
    }).compile();
    controller = moduleRef.get(OutageController);
  });

  it('answers health checks', () => {
    expect(controller.health()).toEqual({ service: 'outage-service', status: 'ok' });
  });

  it('returns an address or a 404 RPC error', () => {
    expect(controller.getAddress({ id: 'lpnu-main' }).queue).toBe('2.1');
    try {
      controller.getAddress({ id: 'nope' });
      throw new Error('expected an error');
    } catch (error) {
      expect(error).toBeInstanceOf(RpcException);
      expect((error as RpcException).getError()).toEqual({ status: 404, message: 'Адресу не знайдено' });
    }
  });

  it('turns invalid input into a 400 RPC error', () => {
    try {
      controller.queueDay({ queue: '3.1', date: 'tomorrow' });
      throw new Error('expected an error');
    } catch (error) {
      expect((error as RpcException).getError()).toMatchObject({ status: 400 });
    }
  });

  it('serves search, day, queue windows and alerts', () => {
    expect(controller.search({ query: 'Стрийська' })[0].id).toBe('stryiska-45');
    expect(controller.day({ date: '2026-12-07' }).windows.length).toBeGreaterThanOrEqual(24);
    expect(controller.queueDay({ queue: '1.1', date: '2026-12-07' })).toHaveLength(3);
    expect(controller.alerts({ date: '2026-12-07', simulate: true })).toHaveLength(1);
  });
});
