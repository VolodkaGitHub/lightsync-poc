import { BadRequestException, Body, Controller, Get, Header, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { PATTERNS, SERVICE_NAMES } from '@lightsync/contracts';
import type {
  CityAddress,
  ClassSession,
  NearbyPoint,
  OutageDay,
  OutageWindow,
  PlanResponse,
  ResearchSummary,
  ServiceHealth,
  ServiceName,
  SessionView,
  StudyGroup,
  WeekDaySummary,
} from '@lightsync/contracts';
import { sessionsToCsv } from './csv';
import { AnswersDto, CreateSessionDto, EventsDto, ExcludeDto, ObservationDto, PlanRequestDto, WeekRequestDto } from './dto';
import { defaultPlanDate, PlanOrchestrator } from './plan.orchestrator';
import { CLIENTS, rpc } from './rpc';

@Controller()
export class HealthController {
  private readonly clients: Record<ServiceName, ClientProxy>;

  constructor(
    @Inject(CLIENTS.outage) outage: ClientProxy,
    @Inject(CLIENTS.schedule) schedule: ClientProxy,
    @Inject(CLIENTS.planner) planner: ClientProxy,
    @Inject(CLIENTS.research) research: ClientProxy,
  ) {
    this.clients = { outage, schedule, planner, research };
  }

  @Get('health')
  async health(): Promise<{ status: 'ok' | 'degraded'; services: ServiceHealth[]; time: string }> {
    const services = await Promise.all(
      SERVICE_NAMES.map(async (name): Promise<ServiceHealth> => {
        const started = Date.now();
        try {
          await rpc(this.clients[name], PATTERNS.health, {}, 1500);
          return { service: `${name}-service`, status: 'ok', latencyMs: Date.now() - started };
        } catch (error) {
          return { service: `${name}-service`, status: 'down', error: (error as Error).message };
        }
      }),
    );
    return { status: services.every((s) => s.status === 'ok') ? 'ok' : 'degraded', services, time: new Date().toISOString() };
  }
}

@Controller()
export class OutageController {
  constructor(@Inject(CLIENTS.outage) private readonly outage: ClientProxy) {}

  @Get('addresses')
  search(@Query('query') query = '', @Query('limit') limit?: string): Promise<CityAddress[]> {
    return rpc(this.outage, PATTERNS.outage.searchAddresses, { query, limit: limit ? Number(limit) : undefined });
  }

  @Get('addresses/:id')
  address(@Param('id') id: string): Promise<CityAddress> {
    return rpc(this.outage, PATTERNS.outage.getAddress, { id });
  }

  @Get('outages')
  day(@Query('date') date?: string): Promise<OutageDay> {
    return rpc(this.outage, PATTERNS.outage.day, { date: date ?? defaultPlanDate() });
  }

  @Get('outages/:queue')
  queue(@Param('queue') queue: string, @Query('date') date?: string): Promise<OutageWindow[]> {
    return rpc(this.outage, PATTERNS.outage.queueDay, { queue, date: date ?? defaultPlanDate() });
  }
}

@Controller('groups')
export class GroupsController {
  constructor(@Inject(CLIENTS.schedule) private readonly schedule: ClientProxy) {}

  @Get()
  list(): Promise<StudyGroup[]> {
    return rpc(this.schedule, PATTERNS.schedule.groups, {});
  }

  @Get(':id')
  group(@Param('id') id: string): Promise<StudyGroup> {
    return rpc(this.schedule, PATTERNS.schedule.group, { id });
  }

  @Get(':id/day')
  day(@Param('id') groupId: string, @Query('date') date?: string): Promise<ClassSession[]> {
    return rpc(this.schedule, PATTERNS.schedule.day, { groupId, date: date ?? defaultPlanDate() });
  }

  @Get(':id/week')
  week(@Param('id') groupId: string, @Query('date') date?: string): Promise<ClassSession[]> {
    return rpc(this.schedule, PATTERNS.schedule.week, { groupId, date: date ?? defaultPlanDate() });
  }
}

@Controller()
export class PlanController {
  constructor(
    private readonly orchestrator: PlanOrchestrator,
    @Inject(CLIENTS.planner) private readonly planner: ClientProxy,
  ) {}

  @Get('today')
  today(): { date: string } {
    return { date: defaultPlanDate() };
  }

  @Post('plan')
  plan(@Body() body: PlanRequestDto): Promise<PlanResponse> {
    return this.orchestrator.plan(body);
  }

  @Post('plan/week')
  week(@Body() body: WeekRequestDto): Promise<WeekDaySummary[]> {
    return this.orchestrator.week(body);
  }

  @Get('points')
  points(@Query('lat') lat: string, @Query('lng') lng: string, @Query('limit') limit?: string): Promise<NearbyPoint[]> {
    // NaN would turn into null in JSON and then into 0 on the other side, so check here.
    const [la, ln] = [Number.parseFloat(lat), Number.parseFloat(lng)];
    if (!Number.isFinite(la) || !Number.isFinite(ln)) throw new BadRequestException('Некоректні координати');
    return rpc(this.planner, PATTERNS.planner.points, { lat: la, lng: ln, limit: limit ? Number(limit) : undefined });
  }
}

@Controller('research')
export class ResearchController {
  constructor(@Inject(CLIENTS.research) private readonly research: ClientProxy) {}

  @Post('sessions')
  create(@Body() body: CreateSessionDto): Promise<SessionView> {
    return rpc(this.research, PATTERNS.research.create, body);
  }

  @Get('sessions')
  list(): Promise<SessionView[]> {
    return rpc(this.research, PATTERNS.research.list, {});
  }

  @Get('summary')
  summary(): Promise<ResearchSummary> {
    return rpc(this.research, PATTERNS.research.summary, {});
  }

  @Get('export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="lightsync-sessions.csv"')
  async exportCsv(): Promise<string> {
    return sessionsToCsv(await rpc<SessionView[]>(this.research, PATTERNS.research.list, {}));
  }

  @Get('sessions/:id')
  get(@Param('id') id: string): Promise<SessionView> {
    return rpc(this.research, PATTERNS.research.get, { id });
  }

  @Post('sessions/:id/events')
  events(@Param('id') id: string, @Body() body: EventsDto): Promise<{ accepted: number }> {
    return rpc(this.research, PATTERNS.research.appendEvents, { id, events: body.events });
  }

  @Patch('sessions/:id/observation')
  observe(@Param('id') id: string, @Body() body: ObservationDto): Promise<SessionView> {
    return rpc(this.research, PATTERNS.research.observe, { id, observation: body });
  }

  @Post('sessions/:id/answers')
  answers(@Param('id') id: string, @Body() body: AnswersDto): Promise<SessionView> {
    return rpc(this.research, PATTERNS.research.answer, { id, answers: body });
  }

  @Post('sessions/:id/finish')
  finish(@Param('id') id: string): Promise<SessionView> {
    return rpc(this.research, PATTERNS.research.finish, { id });
  }

  @Patch('sessions/:id/exclude')
  exclude(@Param('id') id: string, @Body() body: ExcludeDto): Promise<SessionView> {
    return rpc(this.research, PATTERNS.research.exclude, { id, excluded: body.excluded });
  }
}
