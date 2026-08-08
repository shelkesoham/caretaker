import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaretakersController } from './caretakers.controller';
import { MeController } from './me.controller';
import { CaretakersService } from './caretakers.service';
import { CertificationExpiryJob } from './certification-expiry.job';
import { Caretaker } from './entities/caretaker.entity';
import { Certification } from './entities/certification.entity';
import { VerificationModule } from '../verification/verification.module';

@Module({
  imports: [TypeOrmModule.forFeature([Caretaker, Certification]), VerificationModule],
  controllers: [CaretakersController, MeController],
  providers: [CaretakersService, CertificationExpiryJob],
  exports: [CaretakersService],
})
export class CaretakersModule {}