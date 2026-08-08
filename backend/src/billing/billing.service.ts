import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InsurancePolicy } from './entities/insurance-policy.entity';
import { CreateInsurancePolicyDto } from './dto/create-insurance-policy.dto';
import { Payment } from './entities/payment.entity';
import { CaretakerPayout } from './entities/payout.entity';
import { calculatePayoutSplit } from './payout.util';

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(InsurancePolicy) private insurancePoliciesRepo: Repository<InsurancePolicy>,
    @InjectRepository(Payment) private paymentsRepo: Repository<Payment>,
    @InjectRepository(CaretakerPayout) private caretakerPayoutsRepo: Repository<CaretakerPayout>,
  ) {}

  createInsurancePolicy(dto: CreateInsurancePolicyDto) {
    const policy = this.insurancePoliciesRepo.create({
      covers: dto.covers,
      caretaker: dto.caretaker_id ? ({ id: dto.caretaker_id } as any) : null,
      related_booking: dto.related_booking_id ? ({ id: dto.related_booking_id } as any) : null,
      policy_provider: dto.policy_provider,
      policy_number: dto.policy_number,
      coverage_amount: dto.coverage_amount as any,
      effective_from: dto.effective_from as any,
      effective_to: dto.effective_to as any,
    });
    return this.insurancePoliciesRepo.save(policy);
  }

  findForCaretaker(caretakerId: string) {
    return this.insurancePoliciesRepo.find({ where: { caretaker: { id: caretakerId } } });
  }

  /**
   * A simple validity check, ready for Phase 6+ if you ever want to gate
   * something on "does this caretaker have current insurance" — not wired
   * into anything yet, just exposed for later use.
   */
  async hasActiveInsurance(caretakerId: string): Promise<boolean> {
    const now = new Date();
    const policies = await this.findForCaretaker(caretakerId);
    return policies.some(
      (p) => (!p.effective_from || p.effective_from <= now) && (!p.effective_to || p.effective_to >= now),
    );
  }

  async recordSessionPayment(bookingId: string, caretakerId: string, grossAmount: number) {
    // Split extracted to payout.util so the dispatch-offer "estimated payout"
    // shown to a caretaker can't drift from what actually gets written here.
    const {
      platformTakeRate,
      platformFee,
      caretakerPayout: caretakerPayoutAmount,
    } = calculatePayoutSplit(grossAmount);

    const payment = this.paymentsRepo.create({
      booking: { id: bookingId } as any,
      gross_amount: grossAmount as any,
      platform_take_rate: platformTakeRate as any,
      platform_fee: platformFee as any,
      caretaker_payout: caretakerPayoutAmount as any,
      status: 'pending',
    });
    await this.paymentsRepo.save(payment);

    const today = new Date();
    const payout = this.caretakerPayoutsRepo.create({
      caretaker: { id: caretakerId } as any,
      payout_amount: caretakerPayoutAmount as any,
      period_start: today as any,
      period_end: today as any,
      status: 'pending',
    });
    await this.caretakerPayoutsRepo.save(payout);

    return { payment, payout };
  }
}
