import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingStatus, BookingType } from './entities/booking.entity';
import { IncidentsService } from '../incidents/incidents.service';
import { DispatchService } from '../dispatch/dispatch.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { calculateBookingPrice } from './pricing.util';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectRepository(Booking) private bookingsRepo: Repository<Booking>,
    private incidentsService: IncidentsService,
    private dispatchService: DispatchService,
  ) {}

  async create(dto: CreateBookingDto) {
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

    return this.findOne(saved.id);
  }

  async findOne(id: string) {
    const booking = await this.bookingsRepo.findOne({
      where: { id },
      relations: { seeker: true, care_recipient: true, caretaker: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  findAll(status?: string) {
    return this.bookingsRepo.find({
      where: status ? { status: status as BookingStatus } : {},
      order: { created_at: 'DESC' },
    });
  }

  async cancel(id: string, reason?: string) {
    const booking = await this.findOne(id);
    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed booking');
    }
    booking.status = BookingStatus.CANCELLED;
    booking.cancellation_reason = reason ?? (null as any);
    return this.bookingsRepo.save(booking);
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
    const booking = await this.findOne(bookingId);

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
