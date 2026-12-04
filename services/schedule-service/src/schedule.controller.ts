import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { PATTERNS } from '@lightsync/contracts';
import type { ClassSession, ISODate, StudyGroup } from '@lightsync/contracts';
import { ScheduleError, ScheduleService } from './schedule.service';

function guard<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof ScheduleError) throw new RpcException({ status: error.status, message: error.message });
    throw error;
  }
}

@Controller()
export class ScheduleController {
  constructor(private readonly schedule: ScheduleService) {}

  @MessagePattern(PATTERNS.health)
  health() {
    return { service: 'schedule-service', status: 'ok' };
  }

  @MessagePattern(PATTERNS.schedule.groups)
  groups(): StudyGroup[] {
    return this.schedule.groups();
  }

  @MessagePattern(PATTERNS.schedule.group)
  group(@Payload() payload: { id: string }): StudyGroup {
    return guard(() => this.schedule.group(payload?.id));
  }

  @MessagePattern(PATTERNS.schedule.day)
  day(@Payload() payload: { groupId: string; date: ISODate }): ClassSession[] {
    return guard(() => this.schedule.day(payload?.groupId, payload?.date));
  }

  @MessagePattern(PATTERNS.schedule.week)
  week(@Payload() payload: { groupId: string; date: ISODate }): ClassSession[] {
    return guard(() => this.schedule.week(payload?.groupId, payload?.date));
  }
}
