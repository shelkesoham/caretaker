import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CaretakersService } from './caretakers.service';
import { Caretaker, AvailabilityStatus, CaretakerTier } from './entities/caretaker.entity';
import { Certification } from './entities/certification.entity';
import { VerificationService } from '../verification/verification.service';
import { BadRequestException } from '@nestjs/common';

describe('CaretakersService — gating rule', () => {
  let service: CaretakersService;
  let verificationService: Partial<VerificationService>;
  let caretakersRepo: any;
  let certificationsRepo: any;

  beforeEach(async () => {
    caretakersRepo = {
      findOne: jest.fn(),
      save: jest.fn((c) => c),
    };
    certificationsRepo = {
      find: jest.fn(),
    };
    verificationService = {
      allThreeVerificationsCleared: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CaretakersService,
        { provide: getRepositoryToken(Caretaker), useValue: caretakersRepo },
        { provide: getRepositoryToken(Certification), useValue: certificationsRepo },
        { provide: VerificationService, useValue: verificationService },
      ],
    }).compile();

    service = moduleRef.get(CaretakersService);
  });

  it('rejects going online with 2/3 verifications cleared', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1' },
      current_tier: CaretakerTier.TIER_1,
      current_status: AvailabilityStatus.OFFLINE,
    });
    (verificationService.allThreeVerificationsCleared as jest.Mock).mockResolvedValue({
      cleared: false,
      missing: ['reference'],
    });

    await expect(
      service.updateStatus('c1', AvailabilityStatus.ONLINE, 'u1', 'caretaker'),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects going online with an expired certification', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1' },
      current_tier: CaretakerTier.TIER_1,
      current_status: AvailabilityStatus.OFFLINE,
    });
    (verificationService.allThreeVerificationsCleared as jest.Mock).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    certificationsRepo.find.mockResolvedValue([
      { tier: CaretakerTier.TIER_1, status: 'active', expires_at: new Date('2020-01-01') },
    ]);

    await expect(
      service.updateStatus('c1', AvailabilityStatus.ONLINE, 'u1', 'caretaker'),
    ).rejects.toThrow(BadRequestException);
  });

  it('allows going online when fully verified with an unexpired certification', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1' },
      current_tier: CaretakerTier.TIER_1,
      current_status: AvailabilityStatus.OFFLINE,
    });
    (verificationService.allThreeVerificationsCleared as jest.Mock).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    certificationsRepo.find.mockResolvedValue([
      { tier: CaretakerTier.TIER_1, status: 'active', expires_at: future },
    ]);

    const result = await service.updateStatus('c1', AvailabilityStatus.ONLINE, 'u1', 'caretaker');
    expect(result.current_status).toBe(AvailabilityStatus.ONLINE);
  });
});