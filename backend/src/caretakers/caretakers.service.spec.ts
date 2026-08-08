import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CaretakersService } from './caretakers.service';
import {
  Caretaker,
  AvailabilityStatus,
  CaretakerTier,
} from './entities/caretaker.entity';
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
        {
          provide: getRepositoryToken(Certification),
          useValue: certificationsRepo,
        },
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
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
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
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    certificationsRepo.find.mockResolvedValue([
      {
        tier: CaretakerTier.TIER_1,
        status: 'active',
        expires_at: new Date('2020-01-01'),
      },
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
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    certificationsRepo.find.mockResolvedValue([
      { tier: CaretakerTier.TIER_1, status: 'active', expires_at: future },
    ]);

    const result = await service.updateStatus(
      'c1',
      AvailabilityStatus.ONLINE,
      'u1',
      'caretaker',
    );
    expect(result.current_status).toBe(AvailabilityStatus.ONLINE);
  });

  it('sets is_verified only when the gate actually passes', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1' },
      current_tier: CaretakerTier.TIER_1,
      current_status: AvailabilityStatus.OFFLINE,
      is_verified: false,
    });
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    certificationsRepo.find.mockResolvedValue([
      { tier: CaretakerTier.TIER_1, status: 'active', expires_at: future },
    ]);

    const result = await service.updateStatus(
      'c1',
      AvailabilityStatus.ONLINE,
      'u1',
      'caretaker',
    );
    expect(result.is_verified).toBe(true);
  });

  it('does not set is_verified when the gate blocks going online', async () => {
    const caretaker = {
      id: 'c1',
      account: { id: 'u1' },
      current_tier: CaretakerTier.TIER_1,
      current_status: AvailabilityStatus.OFFLINE,
      is_verified: false,
    };
    caretakersRepo.findOne.mockResolvedValue(caretaker);
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: false,
      missing: ['police_check'],
    });

    await expect(
      service.updateStatus('c1', AvailabilityStatus.ONLINE, 'u1', 'caretaker'),
    ).rejects.toThrow(BadRequestException);
    expect(caretaker.is_verified).toBe(false);
  });
});

describe('CaretakersService — self-service bootstrap and trust summary', () => {
  let service: CaretakersService;
  let verificationService: Partial<VerificationService>;
  let caretakersRepo: any;
  let certificationsRepo: any;

  beforeEach(async () => {
    caretakersRepo = {
      findOne: jest.fn(),
      save: jest.fn((c) => ({ ...c, id: c.id ?? 'new-c1' })),
      create: jest.fn((c) => c),
    };
    certificationsRepo = { find: jest.fn().mockResolvedValue([]) };
    verificationService = { allThreeVerificationsCleared: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CaretakersService,
        { provide: getRepositoryToken(Caretaker), useValue: caretakersRepo },
        {
          provide: getRepositoryToken(Certification),
          useValue: certificationsRepo,
        },
        { provide: VerificationService, useValue: verificationService },
      ],
    }).compile();

    service = moduleRef.get(CaretakersService);
  });

  it('returns the existing caretaker row without creating a duplicate', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1' },
    });

    const result = await service.getOrCreateMyCaretaker('u1');

    expect(result.id).toBe('c1');
    expect(caretakersRepo.save).not.toHaveBeenCalled();
  });

  it('creates a tier-1 OFFLINE row on first call', async () => {
    caretakersRepo.findOne.mockResolvedValueOnce(null).mockResolvedValue({
      id: 'new-c1',
      account: { id: 'u1' },
      current_status: AvailabilityStatus.OFFLINE,
    });

    await service.getOrCreateMyCaretaker('u1');

    expect(caretakersRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        current_tier: CaretakerTier.TIER_1,
        current_status: AvailabilityStatus.OFFLINE,
      }),
    );
  });

  it('trust summary reports per-type booleans and never leaks document data', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: {
        id: 'u1',
        full_name: 'Asha K',
        phone_number: '+919999999999',
        email: 'a@b.c',
      },
      current_tier: CaretakerTier.TIER_1,
      is_verified: true,
      years_experience: 3,
      overall_rating: 4.5,
    });
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: false,
      missing: ['police_check'],
    });
    const future = new Date('2030-01-01');
    certificationsRepo.find.mockResolvedValue([
      { tier: CaretakerTier.TIER_1, status: 'active', expires_at: future },
    ]);

    const summary: any = await service.getTrustSummary('c1');

    expect(summary.aadhaar_verified).toBe(true);
    expect(summary.reference_checked).toBe(true);
    expect(summary.police_check_verified).toBe(false);
    // Computed live: the stored is_verified column says true, but a
    // verification is genuinely missing, so the summary must say false.
    expect(summary.is_verified).toBe(false);
    expect(summary.certification_valid_until).toEqual(future);
    expect(summary.full_name).toBe('Asha K');
    // Nothing sensitive crosses the boundary.
    expect(summary.phone_number).toBeUndefined();
    expect(summary.email).toBeUndefined();
    expect(summary.account).toBeUndefined();
    expect(summary.documents).toBeUndefined();
  });

  it('trust summary reports verified when all checks pass and the cert is live', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1', full_name: 'Asha K' },
      current_tier: CaretakerTier.TIER_1,
      is_verified: false, // stale stored column
      years_experience: 3,
      overall_rating: 4.5,
    });
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    certificationsRepo.find.mockResolvedValue([
      {
        tier: CaretakerTier.TIER_1,
        status: 'active',
        expires_at: new Date('2030-01-01'),
      },
    ]);

    const summary: any = await service.getTrustSummary('c1');
    expect(summary.is_verified).toBe(true);
  });

  it('trust summary reports unverified when the certification has expired', async () => {
    caretakersRepo.findOne.mockResolvedValue({
      id: 'c1',
      account: { id: 'u1', full_name: 'Asha K' },
      current_tier: CaretakerTier.TIER_1,
      is_verified: true, // stale stored column
    });
    (
      verificationService.allThreeVerificationsCleared as jest.Mock
    ).mockResolvedValue({
      cleared: true,
      missing: [],
    });
    certificationsRepo.find.mockResolvedValue([
      {
        tier: CaretakerTier.TIER_1,
        status: 'active',
        expires_at: new Date('2020-01-01'),
      },
    ]);

    const summary: any = await service.getTrustSummary('c1');
    expect(summary.is_verified).toBe(false);
    expect(summary.certification_valid_until).toBeNull();
  });
});
