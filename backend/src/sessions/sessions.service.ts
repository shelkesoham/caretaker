import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Redis from 'ioredis';
import { Booking, BookingStatus } from '../bookings/entities/booking.entity';
import { SessionEvent, SessionEventType } from './entities/session-event.entity';
import { CreateSessionEventDto } from './dto/create-session-event.dto';
import { BillingService } from '../billing/billing.service';
import { calculateBookingPrice } from '../bookings/pricing.util';
import { REDIS_CLIENT } from '../auth/redis.provider';

const LOCATION_CACHE_TTL_SECONDS = 300;

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Booking) private bookingsRepo: Repository<Booking>,
    @InjectRepository(SessionEvent) private sessionEventsRepo: Repository<SessionEvent>,
    @Inject(REDIS_CLIENT) private redis: Redis,
    private billingService: BillingService,
  ) {}

  private async findBookingOrThrow(id: string) {
    const booking = await this.bookingsRepo.findOne({
      where: { id },
      relations: { seeker: { account: true }, caretaker: { account: true } },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  private assertIsAssignedCaretaker(booking: Booking, accountId: string, role: string) {
    const isCaretaker = booking.caretaker?.account?.id === accountId;
    if (!isCaretaker && !role.startsWith('ops_')) {
      throw new ForbiddenException('Only the assigned caretaker or ops can do this');
    }
  }

  /**
   * Read access to a booking's session data: the owning seeker, the assigned
   * caretaker, or ops. Broader than assertIsAssignedCaretaker (which guards
   * writes) because the family genuinely needs to see the visit as it happens
   * — that's the whole point of the live-tracking screen.
   */
  private assertCanView(booking: Booking, accountId: string, role: string) {
    const isSeeker = booking.seeker?.account?.id === accountId;
    const isCaretaker = booking.caretaker?.account?.id === accountId;
    if (!isSeeker && !isCaretaker && !role.startsWith('ops_')) {
      throw new ForbiddenException('You do not have access to this booking');
    }
  }

  /**
   * The visit timeline. location_ping rows are excluded by default — during a
   * two-hour session there are hundreds of them and they'd bury the task logs
   * and photo check-ins that the family actually cares about. Pass an explicit
   * ?type=location_ping to get them.
   */
  async listEvents(bookingId: string, accountId: string, role: string, type?: SessionEventType) {
    if (type && !Object.values(SessionEventType).includes(type)) {
      // Would otherwise reach Postgres as an invalid enum literal and 500.
      throw new BadRequestException(
        `Invalid event type "${type}". Valid types: ${Object.values(SessionEventType).join(', ')}`,
      );
    }

    const booking = await this.findBookingOrThrow(bookingId);
    this.assertCanView(booking, accountId, role);

    const qb = this.sessionEventsRepo
      .createQueryBuilder('event')
      .where('event.booking_id = :bookingId', { bookingId })
      .orderBy('event.event_time', 'ASC');

    if (type) {
      qb.andWhere('event.event_type = :type', { type });
    } else {
      qb.andWhere('event.event_type != :ping', { ping: SessionEventType.LOCATION_PING });
    }

    return qb.getMany();
  }

  async checkin(bookingId: string, accountId: string, role: string) {
    const booking = await this.findBookingOrThrow(bookingId);
    this.assertIsAssignedCaretaker(booking, accountId, role);
    if (booking.status !== BookingStatus.MATCHED && booking.status !== BookingStatus.EN_ROUTE) {
      throw new BadRequestException(`Cannot check in from status "${booking.status}"`);
    }
    booking.status = BookingStatus.IN_PROGRESS;
    booking.session_start = new Date();
    return this.bookingsRepo.save(booking);
  }

  async logEvent(bookingId: string, dto: CreateSessionEventDto, accountId: string, role: string) {
    const booking = await this.findBookingOrThrow(bookingId);
    this.assertIsAssignedCaretaker(booking, accountId, role);

    const event = this.sessionEventsRepo.create({
      booking: { id: bookingId } as any,
      event_type: dto.event_type,
      note: dto.note,
      photo_uri: dto.photo_uri,
    });
    const saved = await this.sessionEventsRepo.save(event);

    if (dto.event_type === SessionEventType.LOCATION_PING && dto.latitude != null && dto.longitude != null) {
      await this.sessionEventsRepo.query(
        `UPDATE ops.session_events SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3`,
        [dto.longitude, dto.latitude, saved.id],
      );
      await this.redis.set(
        `booking:location:${bookingId}`,
        JSON.stringify({ latitude: dto.latitude, longitude: dto.longitude, updated_at: new Date().toISOString() }),
        'EX',
        LOCATION_CACHE_TTL_SECONDS,
      );

      // Phase 5 gap #1: the raw UPDATE above sets the geography point, but
      // `saved` is the pre-update object, so the response used to come back
      // with location: null even though the row was correct. Re-fetch so what
      // the client sees matches what's actually stored.
      const refreshed = await this.sessionEventsRepo.findOne({ where: { id: saved.id } });
      if (refreshed) return refreshed;
    }

    return saved;
  }

  async getLatestLocation(bookingId: string, accountId: string, role: string) {
    const booking = await this.findBookingOrThrow(bookingId);
    this.assertCanView(booking, accountId, role);

    const cached = await this.redis.get(`booking:location:${bookingId}`);
    if (cached) {
      return { ...JSON.parse(cached), source: 'cache' };
    }

    const rows: { latitude: number; longitude: number; event_time: Date }[] = await this.sessionEventsRepo.query(
      `SELECT ST_Y(location::geometry) AS latitude, ST_X(location::geometry) AS longitude, event_time
       FROM ops.session_events
       WHERE booking_id = $1 AND event_type = 'location_ping' AND location IS NOT NULL
       ORDER BY event_time DESC LIMIT 1`,
      [bookingId],
    );
    if (rows.length === 0) return null;
    return { latitude: rows[0].latitude, longitude: rows[0].longitude, updated_at: rows[0].event_time, source: 'db' };
  }

  async checkout(bookingId: string, accountId: string, role: string) {
    const booking = await this.findBookingOrThrow(bookingId);
    this.assertIsAssignedCaretaker(booking, accountId, role);
    if (booking.status !== BookingStatus.IN_PROGRESS) {
      throw new BadRequestException(`Cannot check out from status "${booking.status}"`);
    }

    booking.status = BookingStatus.COMPLETED;
    booking.session_end = new Date();
    const saved = await this.bookingsRepo.save(booking);

    const durationHours =
      booking.duration_hours ??
      (booking.session_start
        ? (booking.session_end.getTime() - booking.session_start.getTime()) / (1000 * 60 * 60)
        : 1);
    const price = calculateBookingPrice(booking.required_tier, durationHours, booking.is_surge);
    const { payment, payout } = await this.billingService.recordSessionPayment(
      bookingId,
      booking.caretaker.id,
      price.total,
    );

    return { booking: saved, payment, payout };
  }
}