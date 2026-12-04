import { Logger, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { MemorySessionRepository, PgSessionRepository, SESSION_REPOSITORY } from './repository';
import type { SessionRepository } from './repository';
import { ResearchController } from './research.controller';
import { REQUIRED_SHARE, ResearchService } from './research.service';

export async function createRepository(env: NodeJS.ProcessEnv = process.env): Promise<SessionRepository> {
  const logger = new Logger('research-service');
  if (!env.DATABASE_URL) {
    logger.warn('DATABASE_URL is not set: sessions are kept in memory only');
    return new MemorySessionRepository();
  }
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 5,
    ssl: env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
  const repo = new PgSessionRepository(pool);
  await repo.init();
  logger.log('Sessions are stored in PostgreSQL');
  return repo;
}

@Module({
  controllers: [ResearchController],
  providers: [
    ResearchService,
    { provide: SESSION_REPOSITORY, useFactory: () => createRepository() },
    {
      provide: REQUIRED_SHARE,
      useFactory: () => {
        const share = Number(process.env.RESEARCH_REQUIRED_SHARE ?? 0.75);
        return share > 0 && share <= 1 ? share : 0.75;
      },
    },
  ],
})
export class AppModule {}
