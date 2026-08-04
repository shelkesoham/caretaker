import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DispatchAttempt } from './entities/dispatch-attempt.entity';
import { Booking, BookingStatus } from '../bookings/entities/booking.entity';

const SEARCH_RADIUS_METERS = 5000; // 3-5km per roadmap, using the upper bound
const OFFER_TIMEOUT_SECONDS = 25; // within the roadmap's 20-30s window

@Injectable()
export class DispatchService {
  private readonly logger = new Logger(DispatchService.name);

  constructor(
    @InjectRepository(DispatchAttempt) private dispatchAttemptsRepo: Repository<DispatchAttempt>,
    @InjectRepository(Booking) private bookingsRepo: Repository<Booking>,
  ) {}

  /**
   * Kicked off right after a booking is created. Finds the nearest
   * eligible candidate and offers to them, or escalates immediately if
   * nobody is available at all.
   */
  async startSearch(bookingId: string) {
    const booking = await this.bookingsRepo.findOne({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');

    booking.status = BookingStatus.MATCHING;
    await this.bookingsRepo.save(booking);

    await this.offerToNextCandidate(bookingId);
  }

  /**
   * Finds the nearest online, tier-matching caretaker within the search
   * radius who hasn't already been offered this booking, and creates a
   * dispatch_attempts row for them. Escalates the booking if nobody is
   * left to try.
   */
  async offerToNextCandidate(bookingId: string) {
    const alreadyTried = await this.dispatchAttemptsRepo.find({
      where: { booking: { id: bookingId } },
      relations: { candidate_caretaker: true },
    });
    const excludeIds = alreadyTried.map((a) => a.candidate_caretaker.id);
    const excludeArray = excludeIds.length > 0 ? excludeIds : ['00000000-0000-0000-0000-000000000000'];

    const rows: { id: string }[] = await this.bookingsRepo.query(
      `SELECT c.id FROM caretaker.caretakers c
       JOIN ops.bookings b ON b.id = $1
       JOIN care_seeker.care_recipients cr ON cr.id = b.care_recipient_id
       WHERE c.current_status = 'online'
         AND c.current_tier::text = b.required_tier::text
         AND c.current_location IS NOT NULL
         AND cr.location IS NOT NULL
         AND NOT (c.id = ANY($2::uuid[]))
         AND ST_DWithin(c.current_location, cr.location, $3)
       ORDER BY ST_Distance(c.current_location, cr.location) ASC
       LIMIT 1`,
      [bookingId, excludeArray, SEARCH_RADIUS_METERS],
    );

    if (rows.length === 0) {
      await this.escalate(bookingId);
      return;
    }

    const candidateCaretakerId = rows[0].id;
    const attempt = this.dispatchAttemptsRepo.create({
      booking: { id: bookingId } as any,
      candidate_caretaker: { id: candidateCaretakerId } as any,
      search_radius_km: SEARCH_RADIUS_METERS / 1000,
    });
    await this.dispatchAttemptsRepo.save(attempt);
    this.logger.log(`Offered booking ${bookingId} to caretaker ${candidateCaretakerId}`);
  }

  async respond(attemptId: string, response: 'accept' | 'decline', respondingAccountId: string) {
    const attempt = await this.dispatchAttemptsRepo.findOne({
      where: { id: attemptId },
      relations: { candidate_caretaker: { account: true }, booking: true },
    });
    if (!attempt) throw new NotFoundException('Dispatch attempt not found');
    if (attempt.response) throw new BadRequestException('This offer has already been responded to or timed out');
    if (attempt.candidate_caretaker.account.id !== respondingAccountId) {
      throw new ForbiddenException('This offer was not made to you');
    }

    if (response === 'accept') {
      attempt.response = 'accepted';
      await this.dispatchAttemptsRepo.save(attempt);

      const booking = await this.bookingsRepo.findOne({ where: { id: attempt.booking.id } });
      if (!booking) throw new NotFoundException('Booking not found');
      booking.status = BookingStatus.MATCHED;
      booking.caretaker = { id: attempt.candidate_caretaker.id } as any;
      booking.matched_at = new Date();
      await this.bookingsRepo.save(booking);
      return { attempt, booking };
    }

    attempt.response = 'declined';
    await this.dispatchAttemptsRepo.save(attempt);
    await this.offerToNextCandidate(attempt.booking.id);
    return { attempt };
  }

  /**
   * Called by the timeout cron job (Section 4) for any offer that's been
   * sitting unanswered past OFFER_TIMEOUT_SECONDS.
   */
  async handleTimeout(attempt: DispatchAttempt) {
    attempt.response = 'timeout';
    await this.dispatchAttemptsRepo.save(attempt);
    await this.offerToNextCandidate(attempt.booking.id);
  }

  async escalate(bookingId: string) {
    const booking = await this.bookingsRepo.findOne({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    booking.status = BookingStatus.NO_MATCH_ESCALATED;
    await this.bookingsRepo.save(booking);
    // TODO Phase 6: real push/SMS to ops_dispatch instead of console
    console.log(`[DEV ONLY] DISPATCH ESCALATION — booking ${bookingId} has no available candidates. Notify ops_dispatch.`);
  }

  findTimedOutAttempts() {
    return this.dispatchAttemptsRepo
      .createQueryBuilder('attempt')
      .leftJoinAndSelect('attempt.booking', 'booking')
      .where('attempt.response IS NULL')
      .andWhere(`attempt.offered_at < now() - interval '${OFFER_TIMEOUT_SECONDS} seconds'`)
      .getMany();
  }
}