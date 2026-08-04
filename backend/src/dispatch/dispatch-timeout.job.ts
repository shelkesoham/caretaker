import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DispatchService } from './dispatch.service';

@Injectable()
export class DispatchTimeoutJob {
  private readonly logger = new Logger(DispatchTimeoutJob.name);

  constructor(private dispatchService: DispatchService) {}

  @Cron(CronExpression.EVERY_5_SECONDS)
  async handleTimeouts() {
    const timedOut = await this.dispatchService.findTimedOutAttempts();
    for (const attempt of timedOut) {
      this.logger.log(`Dispatch attempt ${attempt.id} timed out — cascading to next candidate`);
      await this.dispatchService.handleTimeout(attempt);
    }
  }
}