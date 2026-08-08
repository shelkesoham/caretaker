import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BookingsService } from './bookings.service';
import { Booking, BookingStatus } from './entities/booking.entity';
import { Seeker } from '../auth/entities/seeker.entity';
import { CareRecipient } from '../auth/entities/care-recipient.entity';
import { IncidentsService } from '../incidents/incidents.service';
import { DispatchService } from '../dispatch/dispatch.service';

describe('BookingsService — emergency flow', () => {
  let service: BookingsService;
  let bookingsRepo: any;
  let incidentsService: Partial<IncidentsService>;

  // A booking owned by seeker account 'seeker-acct', worked by caretaker
  // account 'caretaker-acct'. Both the party and non-party cases below run
  // against this same shape.
  const bookingFixture = () => ({
    id: 'b1',
    status: BookingStatus.IN_PROGRESS,
    seeker: { id: 's1', account: { id: 'seeker-acct' } },
    caretaker: {
      id: 'c1',
      account: {
        id: 'caretaker-acct',
        full_name: 'Asha K',
        phone_number: '+919999999999',
      },
      current_tier: 'tier_1_companionship',
      is_verified: true,
      overall_rating: 4.5,
    },
  });

  beforeEach(async () => {
    bookingsRepo = {
      findOne: jest.fn().mockResolvedValue(bookingFixture()),
      find: jest.fn().mockResolvedValue([]),
      save: jest.fn((b) => b),
      create: jest.fn((b) => b),
    };
    incidentsService = {
      createEmergencyIncident: jest.fn().mockResolvedValue({ id: 'i1' }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useValue: bookingsRepo },
        {
          provide: getRepositoryToken(Seeker),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(CareRecipient),
          useValue: { findOne: jest.fn() },
        },
        { provide: IncidentsService, useValue: incidentsService },
        { provide: DispatchService, useValue: { startSearch: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(BookingsService);
  });

  it('always creates the incident and flips booking status, even if notification throws', async () => {
    // Force the private notification method to throw, simulating a provider outage.
    jest.spyOn(service as any, 'notifyOnCallContact').mockImplementation(() => {
      throw new Error('Simulated SMS provider outage');
    });

    const result = await service.triggerEmergency(
      'b1',
      'seeker-acct',
      'care_seeker',
    );

    expect(incidentsService.createEmergencyIncident).toHaveBeenCalled();
    expect(bookingsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: BookingStatus.EMERGENCY_ESCALATED }),
    );
    expect(result.incident).toEqual({ id: 'i1' });
    expect(result.status_changed).toBe(true);
  });

  it('loads seeker.account, without which owner detection silently fails', async () => {
    // Regression guard. The first cut of this loaded `seeker: true`, so
    // booking.seeker.account was always undefined and the OWNING seeker was
    // misclassified as a third party — their emergency stopped escalating.
    // Mocked repos happily return whatever fixture you hand them, so only an
    // assertion on the query itself catches this.
    await service.triggerEmergency('b1', 'seeker-acct', 'care_seeker');

    expect(bookingsRepo.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        relations: expect.objectContaining({ seeker: { account: true } }),
      }),
    );
  });

  it('escalates for the assigned caretaker too, not just the seeker', async () => {
    const result = await service.triggerEmergency(
      'b1',
      'caretaker-acct',
      'caretaker',
    );

    expect(result.status_changed).toBe(true);
    expect(bookingsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: BookingStatus.EMERGENCY_ESCALATED }),
    );
  });

  it('escalates for ops', async () => {
    const result = await service.triggerEmergency(
      'b1',
      'some-ops-acct',
      'ops_trust_safety',
    );

    expect(result.status_changed).toBe(true);
  });

  it('still records an incident for a non-party reporter, but does NOT flip the booking', async () => {
    const result = await service.triggerEmergency(
      'b1',
      'stranger-acct',
      'care_seeker',
    );

    // The report itself is never blocked — Phase 3's principle.
    expect(incidentsService.createEmergencyIncident).toHaveBeenCalled();
    expect(result.incident).toEqual({ id: 'i1' });
    // But a stranger cannot destroy someone else's in-progress session.
    expect(result.status_changed).toBe(false);
    expect(bookingsRepo.save).not.toHaveBeenCalled();
    expect(result.booking.status).toBe(BookingStatus.IN_PROGRESS);
  });
});

describe('BookingsService — caretaker field exposure', () => {
  let service: BookingsService;
  let bookingsRepo: any;

  beforeEach(async () => {
    bookingsRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn((b) => b),
      create: jest.fn((b) => b),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useValue: bookingsRepo },
        {
          provide: getRepositoryToken(Seeker),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(CareRecipient),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: IncidentsService,
          useValue: { createEmergencyIncident: jest.fn() },
        },
        { provide: DispatchService, useValue: { startSearch: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(BookingsService);
  });

  it('exposes the caretaker name and phone but strips the rest of the account row', async () => {
    bookingsRepo.findOne.mockResolvedValue({
      id: 'b1',
      status: BookingStatus.MATCHED,
      seeker: { id: 's1', account: { id: 'seeker-acct' } },
      caretaker: {
        id: 'c1',
        current_tier: 'tier_1_companionship',
        is_verified: true,
        overall_rating: 4.5,
        account: {
          id: 'caretaker-acct',
          full_name: 'Asha K',
          phone_number: '+919999999999',
          email: 'asha@example.com',
          city: 'Mumbai',
          status: 'active',
          role: 'caretaker',
        },
      },
    });

    const result: any = await service.findOne(
      'b1',
      'ops-acct',
      'ops_superadmin',
    );

    expect(result.caretaker.full_name).toBe('Asha K');
    expect(result.caretaker.phone_number).toBe('+919999999999');
    expect(result.caretaker.is_verified).toBe(true);
    // The identity row must not leak wholesale.
    expect(result.caretaker.email).toBeUndefined();
    expect(result.caretaker.city).toBeUndefined();
    expect(result.caretaker.role).toBeUndefined();
    expect(result.caretaker.account).toBeUndefined();
  });

  it('reduces the seeker to an account_id reference, not the full identity row', async () => {
    bookingsRepo.findOne.mockResolvedValue({
      id: 'b1',
      status: BookingStatus.MATCHED,
      seeker: {
        id: 's1',
        seeker_type: 'individual',
        is_nri: false,
        account: {
          id: 'seeker-acct',
          full_name: 'Ravi P',
          phone_number: '+918888888888',
          email: 'ravi@example.com',
        },
      },
      caretaker: null,
    });

    const result: any = await service.findOne(
      'b1',
      'ops-acct',
      'ops_superadmin',
    );

    expect(result.seeker.account_id).toBe('seeker-acct');
    expect(result.seeker.account).toBeUndefined();
    expect(result.seeker.phone_number).toBeUndefined();
    expect(result.seeker.email).toBeUndefined();
  });

  it('returns a null caretaker (not a crash) for an unmatched booking', async () => {
    bookingsRepo.findOne.mockResolvedValue({
      id: 'b1',
      status: BookingStatus.MATCHING,
      seeker: { id: 's1', account: { id: 'seeker-acct' } },
      caretaker: null,
    });

    const result: any = await service.findOne(
      'b1',
      'ops-acct',
      'ops_superadmin',
    );
    expect(result.caretaker).toBeNull();
  });
});
