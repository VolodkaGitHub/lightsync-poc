import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DEFAULT_PORTS, SERVICE_NAMES } from '@lightsync/contracts';
import { AppModule } from './app.module';
import { endpoint } from './rpc';
import { configureApp } from './setup';

async function bootstrap() {
  const app = configureApp(await NestFactory.create(AppModule));
  const host = process.env.HOST ?? '0.0.0.0';
  const port = Number(process.env.PORT ?? DEFAULT_PORTS.gateway);
  await app.listen(port, host);
  const logger = new Logger('gateway');
  logger.log(`HTTP API on http://${host}:${port}/api`);
  for (const name of SERVICE_NAMES) {
    const { host: h, port: p } = endpoint(name);
    logger.log(`${name}-service -> ${h}:${p}`);
  }
}

void bootstrap();
