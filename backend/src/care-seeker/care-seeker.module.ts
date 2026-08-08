import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CareSeekerController } from './care-seeker.controller';
import { CareSeekerService } from './care-seeker.service';
import { Seeker } from '../auth/entities/seeker.entity';
import { CareRecipient } from '../auth/entities/care-recipient.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Seeker, CareRecipient])],
  controllers: [CareSeekerController],
  providers: [CareSeekerService],
})
export class CareSeekerModule {}