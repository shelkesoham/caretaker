import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BookingsService } from './bookings.service';
import { Booking, BookingStatus } from './entities/booking.entity';
import { IncidentsService } from '../incidents/incidents.service';

describe('BookingsService — emergency flow', () => {
  let service: BookingsService;
  let bookingsRepo: any;
  let incidentsService: Partial<IncidentsService>;

  beforeEach(async () => {
    bookingsRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'b1', status: BookingStatus.IN_PROGRESS }),
      save: jest.fn((b) => b),
    };
    incidentsService = {
      createEmergencyIncident: jest.fn().mockResolvedValue({ id: 'i1' }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useValue: bookingsRepo },
        { provide: IncidentsService, useValue: incidentsService },
      ],
    }).compile();

    service = moduleRef.get(BookingsService);
  });

  it('always creates the incident and flips booking status, even if notification throws', async () => {
    // Force the private notification method to throw, simulating a provider outage.
    jest.spyOn(service as any, 'notifyOnCallContact').mockImplementation(() => {
      throw new Error('Simulated SMS provider outage');
    });

    const result = await service.triggerEmergency('b1', 'u1');

    expect(incidentsService.createEmergencyIncident).toHaveBeenCalled();
    expect(bookingsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: BookingStatus.EMERGENCY_ESCALATED }),
    );
    expect(result.incident).toEqual({ id: 'i1' });
  });
});