import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DEFAULT_PORTS } from '@lightsync/contracts';
import { AppModule } from './app.module';

async function bootstrap() {
  const host = process.env.TCP_HOST ?? '0.0.0.0';
  const port = Number(process.env.TCP_PORT ?? DEFAULT_PORTS.schedule);
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.TCP,
    options: { host, port },
  });
  app.enableShutdownHooks();
  await app.listen();
  new Logger('schedule-service').log(`TCP microservice listening on ${host}:${port}`);
}

void bootstrap();
