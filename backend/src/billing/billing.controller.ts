import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { BillingService } from './billing.service';
import { CreateInsurancePolicyDto } from './dto/create-insurance-policy.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Audited } from '../auth/decorators/audited.decorator';
import { AccountRole } from '../auth/entities/account.entity';

@Controller('billing')
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Post('insurance-policies')
  @Roles(AccountRole.OPS_SUPERADMIN, AccountRole.OPS_TRUST_SAFETY)
  @Audited('insurance_policy')
  createInsurancePolicy(@Body() dto: CreateInsurancePolicyDto) {
    return this.billingService.createInsurancePolicy(dto);
  }

  @Get('insurance-policies/caretaker/:caretakerId')
  @Roles(AccountRole.OPS_SUPERADMIN, AccountRole.OPS_TRUST_SAFETY, AccountRole.CARETAKER)
  @Audited('insurance_policy')
  findForCaretaker(@Param('caretakerId') caretakerId: string) {
    return this.billingService.findForCaretaker(caretakerId);
  }
}