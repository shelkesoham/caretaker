import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaretakersService } from './caretakers.service';
import { Caretaker, AvailabilityStatus } from './entities/caretaker.entity';

@Injectable()
export class CertificationExpiryJob {
  private readonly logger = new Logger(CertificationExpiryJob.name);

  constructor(
    private caretakersService: CaretakersService,
    @InjectRepository(Caretaker) private caretakersRepo: Repository<Caretaker>,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleExpiredCertifications() {
    const affected = await this.caretakersService.findOnlineCaretakersWithExpiredCerts();
    this.logger.log(`Found ${affected.length} online caretaker(s) with expired certifications`);

    for (const caretaker of affected) {
      caretaker.current_status = AvailabilityStatus.OFFLINE;
      await this.caretakersRepo.save(caretaker);
      this.logger.log(`Flipped caretaker ${caretaker.id} offline — expired certification`);
      // TODO Phase 6: also create a re-verification queue entry / notify ops
    }
  }
}