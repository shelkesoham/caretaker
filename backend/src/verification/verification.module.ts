import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';
import { VerificationDocument } from './entities/document.entity';
import { ReferenceCheck } from './entities/reference-check.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VerificationDocument, ReferenceCheck])],
  controllers: [VerificationController],
  providers: [VerificationService],
  exports: [VerificationService],
})
export class VerificationModule {}