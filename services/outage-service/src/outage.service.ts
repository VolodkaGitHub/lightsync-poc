import { Injectable } from '@nestjs/common';
import { addDays, isISODate, isQueueId, QUEUE_IDS } from '@lightsync/contracts';
import type { AirAlert, CityAddress, ISODate, OutageDay, OutageWindow, QueueId } from '@lightsync/contracts';
import { ADDRESSES, normalizeQuery } from './data/addresses';
import { outageWindows } from './data/outage-schedule';

export class InvalidInputError extends Error {}

@Injectable()
export class OutageService {
  searchAddresses(query: string, limit = 8): CityAddress[] {
    const q = normalizeQuery(query ?? '');
    if (q.length < 2) return [];
    const tokens = q.split(' ');
    const max = Math.min(Math.max(1, Math.floor(limit) || 8), 20);

    return ADDRESSES.map((address) => {
      const words = normalizeQuery(`${address.street} ${address.house} ${address.district} ${address.note ?? ''}`).split(' ');
      const matches = tokens.every((token) => words.some((word) => word.startsWith(token)));
      if (!matches) return null;
      const exactHouse = tokens.includes(address.house.toLowerCase());
      return { address, score: exactHouse ? 0 : 1 };
    })
      .filter((item): item is { address: CityAddress; score: number } => item !== null)
      .sort((a, b) => a.score - b.score || a.address.label.localeCompare(b.address.label, 'uk'))
      .slice(0, max)
      .map((item) => item.address);
  }

  getAddress(id: string): CityAddress | undefined {
    return ADDRESSES.find((address) => address.id === id);
  }

  windowsFor(queue: QueueId, date: ISODate): OutageWindow[] {
    if (!isQueueId(queue)) throw new InvalidInputError(`Невідома черга: ${String(queue)}`);
    if (!isISODate(date)) throw new InvalidInputError(`Некоректна дата: ${String(date)}`);
    return outageWindows(queue, date);
  }

  day(date: ISODate): OutageDay {
    if (!isISODate(date)) throw new InvalidInputError(`Некоректна дата: ${String(date)}`);
    return {
      date,
      city: 'Львів',
      source: 'Демонстраційний графік погодинних відключень (зразкові дані POC)',
      publishedAt: `${addDays(date, -1)}T20:00:00+02:00`,
      windows: QUEUE_IDS.flatMap((queue) => outageWindows(queue, date)),
    };
  }

  /** Air alerts are only simulated in the POC, on request. */
  alerts(date: ISODate, simulate: boolean): AirAlert[] {
    if (!isISODate(date)) throw new InvalidInputError(`Некоректна дата: ${String(date)}`);
    if (!simulate) return [];
    return [{ id: `alert-${date}`, date, start: '11:40', end: '12:25', region: 'Львівська область', simulated: true }];
  }
}
