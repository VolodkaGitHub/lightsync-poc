import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { SERVICE_NAMES } from '@lightsync/contracts';
import { GroupsController, HealthController, OutageController, PlanController, ResearchController } from './controllers';
import { PlanOrchestrator } from './plan.orchestrator';
import { CLIENTS, endpoint } from './rpc';

@Module({
  imports: [
    ClientsModule.registerAsync(
      SERVICE_NAMES.map((name) => ({
        name: CLIENTS[name],
        // Read the environment when the module starts, so tests and deployments can point to other hosts.
        useFactory: () => ({ transport: Transport.TCP as const, options: endpoint(name) }),
      })),
    ),
  ],
  controllers: [HealthController, OutageController, GroupsController, PlanController, ResearchController],
  providers: [PlanOrchestrator],
})
export class AppModule {}
