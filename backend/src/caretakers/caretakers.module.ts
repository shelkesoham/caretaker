import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaretakersController } from './caretakers.controller';
import { CaretakersService } from './caretakers.service';
import { Caretaker } from './entities/caretaker.entity';
import { Certification } from './entities/certification.entity';
import { VerificationModule } from '../verification/verification.module';

@Module({
  imports: [TypeOrmModule.forFeature([Caretaker, Certification]), VerificationModule],
  controllers: [CaretakersController],
  providers: [CaretakersService],
  exports: [CaretakersService],
})
export class CaretakersModule {}