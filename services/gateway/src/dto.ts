import { IsArray, IsBoolean, IsIn, IsInt, IsObject, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';
import type { ClassFormat, CreateSessionBody, PlanRequestBody, ResearchScenario } from '@lightsync/contracts';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class PlanRequestDto implements PlanRequestBody {
  @IsOptional()
  @Matches(DATE_RE, { message: 'date має бути у форматі РРРР-ММ-ДД' })
  date?: string;

  @IsString()
  @Length(1, 64)
  homeAddressId!: string;

  @IsString()
  @Length(1, 64)
  groupId!: string;

  @IsOptional()
  @IsObject()
  formatOverrides?: Record<string, ClassFormat>;

  @IsOptional()
  @IsBoolean()
  simulateAlert?: boolean;
}

export class WeekRequestDto {
  @IsOptional()
  @Matches(DATE_RE, { message: 'from має бути у форматі РРРР-ММ-ДД' })
  from?: string;

  @IsString()
  @Length(1, 64)
  homeAddressId!: string;

  @IsString()
  @Length(1, 64)
  groupId!: string;

  @IsOptional()
  @IsObject()
  formatOverrides?: Record<string, ClassFormat>;
}

export class CreateSessionDto implements CreateSessionBody {
  @IsString()
  @Length(1, 40)
  participant!: string;

  @IsOptional()
  @IsIn(['signal', 'baseline'])
  scenario?: ResearchScenario;

  @IsOptional()
  @IsIn(['mobile', 'desktop', 'unknown'])
  device?: 'mobile' | 'desktop' | 'unknown';
}

export class EventsDto {
  @IsArray()
  events!: unknown[];
}

export class ObservationDto {
  @IsOptional() @IsBoolean() identifiedClass?: boolean | null;
  @IsOptional() @IsBoolean() identifiedTime?: boolean | null;
  @IsOptional() @IsBoolean() namedAction?: boolean | null;
  @IsOptional() @IsBoolean() neededHelp?: boolean | null;
  @IsOptional() @IsString() @MaxLength(2000) quote?: string;
  @IsOptional() @IsString() @MaxLength(2000) usability?: string;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}

export class AnswersDto {
  @IsOptional() @IsString() @MaxLength(500) affectedClass?: string;
  @IsOptional() @IsString() @MaxLength(500) outageTime?: string;
  @IsOptional() @IsString() @MaxLength(500) action?: string;
  @IsOptional() @IsString() @MaxLength(500) difficulties?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) usefulness?: number | null;
}

export class ExcludeDto {
  @IsBoolean()
  excluded!: boolean;
}
