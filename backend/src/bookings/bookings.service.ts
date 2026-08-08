import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingStatus, BookingType } from './entities/booking.entity';
import { Seeker } from '../auth/entities/seeker.entity';
import { CareRecipient } from '../auth/entities/care-recipient.entity';
import { AccountRole } from '../auth/entities/account.entity';
import { IncidentsService } from '../incidents/incidents.service';
import { DispatchService } from '../dispatch/dispatch.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { calculateBookingPrice } from './pricing.util';

/**
 * Both account relations are loaded, for different reasons:
 *  - caretaker.account so the family app can show a human name and a contact
 *    number instead of a bare UUID;
 *  - seeker.account because triggerEmergency has to answer "is this caller
 *    the owner of this booking", and it can't without the account id.
 *
 * Both are stripped down to allowlists in toBookingView before anything
 * leaves the service.
 */
const BOOKING_RELATIONS = {
  seeker: { account: true },
  care_recipient: true,
  caretaker: { account: true },
} as const;

/**
 * The caretaker fields a booking response is allowed to carry. Deliberately
 * an explicit allowlist rather than spreading the Account entity: loading
 * `caretaker: { account: true }` pulls the full identity row (email, city,
 * status, timestamps) and none of that belongs in a family-facing payload.
 *
 * phone_number IS included, but only once a caretaker has actually accepted
 * — at that point the two parties are about to be in the same house, so
 * being able to call each other is the correct behaviour. Before matching,
 * booking.caretaker is null and there's nothing to expose.
 */
export interface BookingCaretakerView {
  id: string;
  full_name: string | null;
  phone_number: string | null;
  current_tier: string;
  is_verified: boolean;
  overall_rating: number | null;
}

/**
 * The seeker side is deliberately thinner than the caretaker side. A
 * caretaker looking at their assigned job needs a name and a number to reach
 * the household; nobody needs the seeker's full identity row, so account is
 * reduced to an id reference only.
 */
export interface BookingSeekerView {
  id: string;
  seeker_type: string;
  is_nri: boolean;
  account_id: string | null;
}

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectRepository(Booking) private bookingsRepo: Repository<Booking>,
    @InjectRepository(Seeker) private seekersRepo: Repository<Seeker>,
    @InjectRepository(CareRecipient) private recipientsRepo: Repository<CareRecipient>,
    private incidentsService: IncidentsService,
    private dispatchService: DispatchService,
  ) {}

  async create(dto: CreateBookingDto, requestingAccountId: string) {
    // Ownership gate: the caller may only book under their OWN seeker profile,
    // and only for a care recipient that belongs to that seeker. This closes
    // the Phase 4 gap where any user could name any seeker_id / recipient_id.
    const seeker = await this.seekersRepo.findOne({
      where: { id: dto.seeker_id },
      relations: { account: true },
    });
    if (!seeker) throw new NotFoundException('Seeker not found');
    if (seeker.account?.id !== requestingAccountId) {
      throw new ForbiddenException('You can only create bookings under your own seeker profile');
    }

    const recipient = await this.recipientsRepo.findOne({
      where: { id: dto.care_recipient_id },
      relations: { seeker: true },
    });
    if (!recipient) throw new NotFoundException('Care recipient not found');
    if (recipient.seeker?.id !== seeker.id) {
      throw new ForbiddenException('That care recipient does not belong to your seeker profile');
    }

    const bookingType = dto.booking_type ?? BookingType.INSTANT;

    const booking = this.bookingsRepo.create({
      seeker: { id: dto.seeker_id } as any,
      care_recipient: { id: dto.care_recipient_id } as any,
      required_tier: dto.required_tier,
      booking_type: bookingType,
      duration_hours: dto.duration_hours as any,
      is_surge: dto.is_surge ?? bookingType === BookingType.INSTANT,
      status: BookingStatus.REQUESTED,
    });
    const saved = await this.bookingsRepo.save(booking);

    if (dto.duration_hours) {
      const price = calculateBookingPrice(dto.required_tier, dto.duration_hours, bookingType === BookingType.INSTANT);
      this.logger.log(`Booking ${saved.id} priced at ₹${price.total} (base ₹${price.baseAmount} × ${price.surgeMultiplier})`);
    }

    await this.dispatchService.startSearch(saved.id);

    return this.toBookingView(await this.getBooking(saved.id));
  }

  /**
   * Access rule: ops see any booking; a care_seeker sees only bookings under
   * their own seeker profile; a caretaker sees only bookings they're matched
   * to. Ownership is enforced in the query itself, so a "not yours" booking
   * comes back as 404 rather than leaking its existence.
   */
  async findOne(id: string, requestingAccountId: string, requestingRole: string) {
    if (requestingRole.startsWith('ops_')) {
      return this.toBookingView(await this.getBooking(id));
    }

    const where =
      requestingRole === AccountRole.CARE_SEEKER
        ? { id, seeker: { account: { id: requestingAccountId } } }
        : requestingRole === AccountRole.CARETAKER
          ? { id, caretaker: { account: { id: requestingAccountId } } }
          : null;
    if (!where) throw new ForbiddenException('You do not have access to bookings');

    const booking = await this.bookingsRepo.findOne({
      where,
      relations: BOOKING_RELATIONS,
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return this.toBookingView(booking);
  }

  async findAll(status: string | undefined, requestingAccountId: string, requestingRole: string) {
    const statusWhere = status ? { status: status as BookingStatus } : {};

    if (requestingRole.startsWith('ops_')) {
      const all = await this.bookingsRepo.find({
        where: statusWhere,
        relations: BOOKING_RELATIONS,
        order: { created_at: 'DESC' },
      });
      return all.map((b) => this.toBookingView(b));
    }

    const scope =
      requestingRole === AccountRole.CARE_SEEKER
        ? { seeker: { account: { id: requestingAccountId } } }
        : requestingRole === AccountRole.CARETAKER
          ? { caretaker: { account: { id: requestingAccountId } } }
          : null;
    if (!scope) throw new ForbiddenException('You do not have access to bookings');

    const mine = await this.bookingsRepo.find({
      where: { ...scope, ...statusWhere },
      relations: BOOKING_RELATIONS,
      order: { created_at: 'DESC' },
    });
    return mine.map((b) => this.toBookingView(b));
  }

  async cancel(id: string, reason: string | undefined, requestingAccountId: string, requestingRole: string) {
    const booking = await this.loadOwnedOrOps(id, requestingAccountId, requestingRole);
    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed booking');
    }
    booking.status = BookingStatus.CANCELLED;
    booking.cancellation_reason = reason ?? (null as any);
    const saved = await this.bookingsRepo.save(booking);
    return this.toBookingView(saved);
  }

  /**
   * Loads a booking only if the caller is ops or the owning seeker — used by
   * mutating routes (cancel). Caretakers cannot cancel, so they're excluded.
   */
  private async loadOwnedOrOps(id: string, requestingAccountId: string, requestingRole: string): Promise<Booking> {
    if (requestingRole.startsWith('ops_')) return this.getBooking(id);
    if (requestingRole === AccountRole.CARE_SEEKER) {
      const booking = await this.bookingsRepo.findOne({
        where: { id, seeker: { account: { id: requestingAccountId } } },
        relations: BOOKING_RELATIONS,
      });
      if (!booking) throw new NotFoundException('Booking not found');
      return booking;
    }
    throw new ForbiddenException('Only the booking owner or ops can modify this booking');
  }

  /**
   * Internal, un-authorized fetch. Callers must have already established the
   * caller is allowed to see this booking (ops path, or right after create).
   */
  private async getBooking(id: string): Promise<Booking> {
    const booking = await this.bookingsRepo.findOne({
      where: { id },
      relations: BOOKING_RELATIONS,
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  /**
   * Maps a booking entity to its API shape. The only reason this exists is
   * the account relations: we need the caretaker's name and phone in the
   * family app, but loading that drags whole identity rows along, so every
   * read path funnels through here to strip them back to allowlists.
   */
  private toBookingView(booking: Booking): any {
    const caretaker: BookingCaretakerView | null = booking.caretaker
      ? {
          id: booking.caretaker.id,
          full_name: booking.caretaker.account?.full_name ?? null,
          phone_number: booking.caretaker.account?.phone_number ?? null,
          current_tier: booking.caretaker.current_tier,
          is_verified: booking.caretaker.is_verified,
          overall_rating: booking.caretaker.overall_rating ?? null,
        }
      : null;

    const seeker: BookingSeekerView | null = booking.seeker
      ? {
          id: booking.seeker.id,
          seeker_type: booking.seeker.seeker_type,
          is_nri: booking.seeker.is_nri,
          account_id: booking.seeker.account?.id ?? null,
        }
      : null;

    return { ...booking, caretaker, seeker };
  }

  /**
   * The emergency flow. Per the roadmap's explicit requirement: the DB
   * write (incident creation + booking status flip) must NEVER depend on
   * whether the downstream notification succeeds. Notification failure is
   * caught and logged at two layers — inside notifyOnCallContact itself,
   * and again here at the call site — so even a completely broken
   * notification function can never block or fail this flow.
   *
   * ACCESS DECISION (Phase 5, Step 6 — previously unbounded):
   * Reporting an emergency is never blocked, for anyone authenticated. That
   * is Phase 3's principle and it stands. But flipping a booking to
   * emergency_escalated is destructive to a session, and until now ANY
   * authenticated user holding a booking UUID could do it to a stranger's
   * visit. So the two effects are now split:
   *   - party to the booking (seeker / assigned caretaker) or ops
   *       -> incident created AND booking escalated (unchanged behaviour)
   *   - anyone else
   *       -> incident STILL created and ops STILL notified, but the booking
   *          status is left alone. Nothing is silently swallowed; a real
   *          third-party report reaches ops through the incident record.
   */
  async triggerEmergency(bookingId: string, reportedByAccountId: string, requestingRole?: string) {
    const booking = await this.getBooking(bookingId);

    const isSeeker = booking.seeker?.account?.id === reportedByAccountId;
    const isCaretaker = booking.caretaker?.account?.id === reportedByAccountId;
    const isOps = (requestingRole ?? '').startsWith('ops_');
    const isPartyToBooking = isSeeker || isCaretaker || isOps;

    // Always first, always unconditional — an emergency report is never gated.
    const incident = await this.incidentsService.createEmergencyIncident(
      bookingId,
      reportedByAccountId,
      isPartyToBooking
        ? 'Emergency button triggered during active booking'
        : 'Emergency reported by a third party not attached to this booking',
    );

    if (isPartyToBooking) {
      booking.status = BookingStatus.EMERGENCY_ESCALATED;
      await this.bookingsRepo.save(booking);
    } else {
      this.logger.warn(
        `Emergency on booking ${bookingId} reported by non-party account ${reportedByAccountId}; ` +
          `incident ${incident.id} created but booking status left unchanged.`,
      );
    }

    try {
      this.notifyOnCallContact(bookingId, incident.id);
    } catch (err) {
      this.logger.error(`Notification call itself failed unexpectedly for booking ${bookingId}: ${err.message}`);
    }

    return { incident, booking: this.toBookingView(booking), status_changed: isPartyToBooking };
  }

  /**
   * Stand-in for a real SMS/push provider (same dev-mode pattern as
   * Phase 1's OTP). Swap for real ops routing in Phase 6, per the roadmap.
   * Deliberately swallows all errors — a provider outage must never surface
   * to the caller or block the emergency DB write above.
   */
  private notifyOnCallContact(bookingId: string, incidentId: string) {
    try {
      // TODO Phase 6: replace with real SMS/push to ops on-call routing
      console.log(`[DEV ONLY] EMERGENCY ALERT — booking ${bookingId}, incident ${incidentId}. Notify on-call contact now.`);
    } catch (err) {
      this.logger.error(`Notification failed for emergency on booking ${bookingId}: ${err.message}`);
    }
  }
}
