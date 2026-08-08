import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DispatchAttempt } from './entities/dispatch-attempt.entity';
import { Booking, BookingStatus } from '../bookings/entities/booking.entity';
import { calculateBookingPrice } from '../bookings/pricing.util';
import { calculatePayoutSplit } from '../billing/payout.util';

const SEARCH_RADIUS_METERS = 5000; // 3-5km per roadmap, using the upper bound
export const OFFER_TIMEOUT_SECONDS = 25; // within the roadmap's 20-30s window

/**
 * One open offer, as the caretaker app needs to render it. Everything here
 * is either the caretaker's own data or data about a job they've been
 * offered and are about to walk into — no other caretaker's info, and no
 * seeker contact details until they accept.
 */
export interface OpenOffer {
  attempt_id: string;
  offered_at: Date;
  expires_at: Date;
  booking_id: string;
  required_tier: string;
  booking_type: string;
  duration_hours: number | null;
  is_surge: boolean;
  care_recipient_name: string;
  city: string | null;
  address_line: string | null;
  distance_meters: number | null;
  estimated_payout: number | null;
}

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

  /**
   * The caretaker's offer inbox. Without this there is no way for a caretaker
   * to ever learn an attemptId, so the accept/decline route is unreachable
   * from a real client.
   *
   * Scoped by the JWT's account id — a caretaker can only ever see offers made
   * to them. The freshness window uses the same OFFER_TIMEOUT_SECONDS constant
   * that DispatchTimeoutJob cascades on, so an offer can never be visible here
   * after the cron has already given it away (and vice versa).
   *
   * Enum comparison across tables is cast to ::text, per the Phase 4 lesson.
   */
  async findOpenOffersForAccount(accountId: string): Promise<OpenOffer[]> {
    const rows: any[] = await this.dispatchAttemptsRepo.query(
      `SELECT da.id                AS attempt_id,
              da.offered_at        AS offered_at,
              da.offered_at + ($2 || ' seconds')::interval AS expires_at,
              b.id                 AS booking_id,
              b.required_tier::text AS required_tier,
              b.booking_type::text  AS booking_type,
              b.duration_hours     AS duration_hours,
              b.is_surge           AS is_surge,
              cr.full_name         AS care_recipient_name,
              cr.city              AS city,
              cr.address_line      AS address_line,
              CASE
                WHEN c.current_location IS NOT NULL AND cr.location IS NOT NULL
                THEN ROUND(ST_Distance(c.current_location, cr.location)::numeric, 0)
                ELSE NULL
              END                  AS distance_meters
       FROM ops.dispatch_attempts da
       JOIN caretaker.caretakers c ON c.id = da.candidate_caretaker_id
       JOIN ops.bookings b ON b.id = da.booking_id
       JOIN care_seeker.care_recipients cr ON cr.id = b.care_recipient_id
       WHERE c.account_id = $1
         AND da.response IS NULL
         AND da.offered_at > now() - ($2 || ' seconds')::interval
         AND b.status::text = 'matching'
       ORDER BY da.offered_at DESC`,
      [accountId, OFFER_TIMEOUT_SECONDS],
    );

    return rows.map((r) => {
      const durationHours = r.duration_hours != null ? Number(r.duration_hours) : null;
      let estimatedPayout: number | null = null;
      if (durationHours != null) {
        try {
          const price = calculateBookingPrice(r.required_tier, durationHours, r.is_surge);
          estimatedPayout = calculatePayoutSplit(price.total).caretakerPayout;
        } catch {
          // Unknown tier in the rate table shouldn't hide an otherwise valid
          // offer from the caretaker — just omit the estimate.
          estimatedPayout = null;
        }
      }

      return {
        attempt_id: r.attempt_id,
        offered_at: r.offered_at,
        expires_at: r.expires_at,
        booking_id: r.booking_id,
        required_tier: r.required_tier,
        booking_type: r.booking_type,
        duration_hours: durationHours,
        is_surge: r.is_surge,
        care_recipient_name: r.care_recipient_name,
        city: r.city,
        address_line: r.address_line,
        distance_meters: r.distance_meters != null ? Number(r.distance_meters) : null,
        estimated_payout: estimatedPayout,
      };
    });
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