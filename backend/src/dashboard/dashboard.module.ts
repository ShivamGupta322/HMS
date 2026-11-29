import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { SummaryCache } from './summary-cache';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, SummaryCache],
})
export class DashboardModule {}
