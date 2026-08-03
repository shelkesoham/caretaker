import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingStatus } from './entities/booking.entity';
import { IncidentsService } from '../incidents/incidents.service';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectRepository(Booking) private bookingsRepo: Repository<Booking>,
    private incidentsService: IncidentsService,
  ) {}

  async findOne(id: string) {
    const booking = await this.bookingsRepo.findOne({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  /**
   * The emergency flow. Per the roadmap's explicit requirement: the DB
   * write (incident creation + booking status flip) must NEVER depend on
   * whether the downstream notification succeeds. Notification failure is
   * caught and logged — it never throws, never rolls back, never blocks.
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

    this.notifyOnCallContact(bookingId, incident.id); // never awaited-and-thrown into the response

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