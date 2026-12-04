import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { PATTERNS } from '@lightsync/contracts';
import type { AirAlert, CityAddress, ISODate, OutageDay, OutageWindow, QueueId } from '@lightsync/contracts';
import { InvalidInputError, OutageService } from './outage.service';

function guard<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof InvalidInputError) throw new RpcException({ status: 400, message: error.message });
    throw error;
  }
}

@Controller()
export class OutageController {
  constructor(private readonly outages: OutageService) {}

  @MessagePattern(PATTERNS.health)
  health() {
    return { service: 'outage-service', status: 'ok' };
  }

  @MessagePattern(PATTERNS.outage.searchAddresses)
  search(@Payload() payload: { query: string; limit?: number }): CityAddress[] {
    return this.outages.searchAddresses(payload?.query ?? '', payload?.limit);
  }

  @MessagePattern(PATTERNS.outage.getAddress)
  getAddress(@Payload() payload: { id: string }): CityAddress {
    const address = this.outages.getAddress(payload?.id);
    if (!address) throw new RpcException({ status: 404, message: 'Адресу не знайдено' });
    return address;
  }

  @MessagePattern(PATTERNS.outage.day)
  day(@Payload() payload: { date: ISODate }): OutageDay {
    return guard(() => this.outages.day(payload?.date));
  }

  @MessagePattern(PATTERNS.outage.queueDay)
  queueDay(@Payload() payload: { queue: QueueId; date: ISODate }): OutageWindow[] {
    return guard(() => this.outages.windowsFor(payload?.queue, payload?.date));
  }

  @MessagePattern(PATTERNS.outage.alerts)
  alerts(@Payload() payload: { date: ISODate; simulate?: boolean }): AirAlert[] {
    return guard(() => this.outages.alerts(payload?.date, Boolean(payload?.simulate)));
  }
}
