import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { PATTERNS } from '@lightsync/contracts';
import type { DayPlan, NearbyPoint, PlanInput } from '@lightsync/contracts';
import { PlannerInputError, PlannerService } from './planner.service';

function guard<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof PlannerInputError) throw new RpcException({ status: 400, message: error.message });
    throw error;
  }
}

@Controller()
export class PlannerController {
  constructor(private readonly planner: PlannerService) {}

  @MessagePattern(PATTERNS.health)
  health() {
    return { service: 'planner-service', status: 'ok' };
  }

  @MessagePattern(PATTERNS.planner.plan)
  plan(@Payload() input: PlanInput): DayPlan {
    return guard(() => this.planner.plan(input));
  }

  @MessagePattern(PATTERNS.planner.points)
  points(@Payload() payload: { lat: number; lng: number; limit?: number }): NearbyPoint[] {
    return guard(() => this.planner.nearby(Number(payload?.lat), Number(payload?.lng), payload?.limit));
  }
}
