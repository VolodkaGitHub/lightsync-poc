import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { PATTERNS } from '@lightsync/contracts';
import type { CreateSessionBody, ResearchSummary, SessionView } from '@lightsync/contracts';
import { ResearchError } from './research.model';
import { ResearchService } from './research.service';

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ResearchError) throw new RpcException({ status: error.status, message: error.message });
    throw error;
  }
}

@Controller()
export class ResearchController {
  constructor(private readonly research: ResearchService) {}

  @MessagePattern(PATTERNS.health)
  health() {
    return { service: 'research-service', status: 'ok', storage: this.research.storage };
  }

  @MessagePattern(PATTERNS.research.create)
  create(@Payload() body: CreateSessionBody): Promise<SessionView> {
    return guard(() => this.research.create(body));
  }

  @MessagePattern(PATTERNS.research.list)
  list(): Promise<SessionView[]> {
    return guard(() => this.research.list());
  }

  @MessagePattern(PATTERNS.research.get)
  get(@Payload() payload: { id: string }): Promise<SessionView> {
    return guard(() => this.research.get(payload?.id));
  }

  @MessagePattern(PATTERNS.research.appendEvents)
  appendEvents(@Payload() payload: { id: string; events: unknown }): Promise<{ accepted: number }> {
    return guard(() => this.research.appendEvents(payload?.id, payload?.events));
  }

  @MessagePattern(PATTERNS.research.observe)
  observe(@Payload() payload: { id: string; observation: unknown }): Promise<SessionView> {
    return guard(() => this.research.observe(payload?.id, payload?.observation));
  }

  @MessagePattern(PATTERNS.research.answer)
  answer(@Payload() payload: { id: string; answers: unknown }): Promise<SessionView> {
    return guard(() => this.research.answer(payload?.id, payload?.answers));
  }

  @MessagePattern(PATTERNS.research.finish)
  finish(@Payload() payload: { id: string }): Promise<SessionView> {
    return guard(() => this.research.finish(payload?.id));
  }

  @MessagePattern(PATTERNS.research.exclude)
  exclude(@Payload() payload: { id: string; excluded: boolean }): Promise<SessionView> {
    return guard(() => this.research.exclude(payload?.id, payload?.excluded));
  }

  @MessagePattern(PATTERNS.research.summary)
  summary(): Promise<ResearchSummary> {
    return guard(() => this.research.summary());
  }
}
