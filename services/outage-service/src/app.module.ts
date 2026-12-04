import { Module } from '@nestjs/common';
import { OutageController } from './outage.controller';
import { OutageService } from './outage.service';

@Module({
  controllers: [OutageController],
  providers: [OutageService],
})
export class AppModule {}
