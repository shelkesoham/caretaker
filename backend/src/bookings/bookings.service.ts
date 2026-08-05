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

    return this.getBooking(saved.id);
  }

  /**
   * Access rule: ops see any booking; a care_seeker sees only bookings under
   * their own seeker profile; a caretaker sees only bookings they're matched
   * to. Ownership is enforced in the query itself, so a "not yours" booking
   * comes back as 404 rather than leaking its existence.
   */
  async findOne(id: string, requestingAccountId: string, requestingRole: string) {
    if (requestingRole.startsWith('ops_')) {
      return this.getBooking(id);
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
      relations: { seeker: true, care_recipient: true, caretaker: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  findAll(status: string | undefined, requestingAccountId: string, requestingRole: string) {
    const statusWhere = status ? { status: status as BookingStatus } : {};

    if (requestingRole.startsWith('ops_')) {
      return this.bookingsRepo.find({ where: statusWhere, order: { created_at: 'DESC' } });
    }

    const scope =
      requestingRole === AccountRole.CARE_SEEKER
        ? { seeker: { account: { id: requestingAccountId } } }
        : requestingRole === AccountRole.CARETAKER
          ? { caretaker: { account: { id: requestingAccountId } } }
          : null;
    if (!scope) throw new ForbiddenException('You do not have access to bookings');

    return this.bookingsRepo.find({
      where: { ...scope, ...statusWhere },
      relations: { seeker: true, care_recipient: true, caretaker: true },
      order: { created_at: 'DESC' },
    });
  }

  async cancel(id: string, reason: string | undefined, requestingAccountId: string, requestingRole: string) {
    const booking = await this.loadOwnedOrOps(id, requestingAccountId, requestingRole);
    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed booking');
    }
    booking.status = BookingStatus.CANCELLED;
    booking.cancellation_reason = reason ?? (null as any);
    return this.bookingsRepo.save(booking);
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
        relations: { seeker: true, care_recipient: true, caretaker: true },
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
      relations: { seeker: true, care_recipient: true, caretaker: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  /**
   * The emergency flow. Per the roadmap's explicit requirement: the DB
   * write (incident creation + booking status flip) must NEVER depend on
   * whether the downstream notification succeeds. Notification failure is
   * caught and logged at two layers — inside notifyOnCallContact itself,
   * and again here at the call site — so even a completely broken
   * notification function can never block or fail this flow.
   */
  async triggerEmergency(bookingId: string, reportedByAccountId: string) {
    const booking = await this.getBooking(bookingId);

    const incident = await this.incidentsService.createEmergencyIncident(
      bookingId,
      reportedByAccountId,
      'Emergency button triggered during active booking',
    );

    booking.status = BookingStatus.EMERGENCY_ESCALATED;
    await this.bookingsRepo.save(booking);

    try {
      this.notifyOnCallContact(bookingId, incident.id);
    } catch (err) {
      this.logger.error(`Notification call itself failed unexpectedly for booking ${bookingId}: ${err.message}`);
    }

    return { incident, booking };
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
