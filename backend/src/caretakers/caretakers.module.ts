import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Caretaker } from './entities/caretaker.entity';
import { Certification } from './entities/certification.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Caretaker, Certification])],
})
export class CaretakersModule {}