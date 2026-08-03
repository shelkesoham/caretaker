import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { InsurancePolicy } from './entities/insurance-policy.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InsurancePolicy])],
  controllers: [BillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}