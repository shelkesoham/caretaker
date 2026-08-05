import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Caretaker, AvailabilityStatus } from './entities/caretaker.entity';
import { Certification } from './entities/certification.entity';
import { VerificationService } from '../verification/verification.service';

export interface NearbyCaretaker {
  id: string;
  current_tier: string;
  distance_meters: number;
}

@Injectable()
export class CaretakersService {
  constructor(
    @InjectRepository(Caretaker) private caretakersRepo: Repository<Caretaker>,
    @InjectRepository(Certification) private certificationsRepo: Repository<Certification>,
    private verificationService: VerificationService,
  ) {}

  async findOne(id: string) {
    const caretaker = await this.caretakersRepo.findOne({ where: { id }, relations: { account: true } });
    if (!caretaker) throw new NotFoundException('Caretaker not found');
    return caretaker;
  }

  /**
   * Read-only browse: returns EVERY online caretaker within the radius of a
   * given point, nearest first, with the distance in metres. This is the
   * user-facing "show me caretakers around me" list — deliberately separate
   * from DispatchService.offerToNextCandidate, which picks a single caretaker
   * to auto-offer a job to. Nothing here writes to the DB.
   */
  async findNearbyCaretakers(
    latitude: number,
    longitude: number,
    radiusMeters = 5000,
    tier?: string,
  ): Promise<NearbyCaretaker[]> {
    const rows: NearbyCaretaker[] = await this.caretakersRepo.query(
      `SELECT c.id,
              c.current_tier,
              ROUND(ST_Distance(
                c.current_location,
                ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
              )::numeric, 0) AS distance_meters
       FROM caretaker.caretakers c
       WHERE c.current_status = 'online'
         AND c.current_location IS NOT NULL
         AND ($4::text IS NULL OR c.current_tier::text = $4::text)
         AND ST_DWithin(
               c.current_location,
               ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
               $3
             )
       ORDER BY distance_meters ASC`,
      [longitude, latitude, radiusMeters, tier ?? null],
    );
    return rows;
  }

  /**
   * The gating rule, enforced here in the service layer — not just validated
   * in a DTO. This is the single source of truth for "can this caretaker
   * go online," and every code path that flips status must go through it.
   */
  async updateLocation(caretakerId: string, latitude: number, longitude: number) {
    await this.caretakersRepo.query(
      `UPDATE caretaker.caretakers
       SET current_location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, location_updated_at = now()
       WHERE id = $3`,
      [longitude, latitude, caretakerId],
    );
    return this.findOne(caretakerId);
  }

  async updateStatus(caretakerId: string, requestedStatus: AvailabilityStatus, requestingUserId: string, requestingUserRole: string) {
    const caretaker = await this.findOne(caretakerId);

    const isSelf = caretaker.account?.id === requestingUserId;
    const isOps = requestingUserRole.startsWith('ops_');
    if (!isSelf && !isOps) {
      throw new ForbiddenException('You can only change your own caretaker status');
    }

    if (requestedStatus !== AvailabilityStatus.ONLINE) {
      caretaker.current_status = requestedStatus;
      return this.caretakersRepo.save(caretaker);
    }

    // Requesting ONLINE — run the gate.
    const { cleared, missing } = await this.verificationService.allThreeVerificationsCleared(caretakerId);
    if (!cleared) {
      throw new BadRequestException({
        message: 'Cannot go online — verification incomplete',
        missing_verifications: missing,
      });
    }

    const hasUnexpiredCertForTier = await this.hasUnexpiredCertificationForTier(caretakerId, caretaker.current_tier);
    if (!hasUnexpiredCertForTier) {
      throw new BadRequestException({
        message: 'Cannot go online — no unexpired certification matching your current tier',
      });
    }

    caretaker.current_status = AvailabilityStatus.ONLINE;
    return this.caretakersRepo.save(caretaker);
  }

  async hasUnexpiredCertificationForTier(caretakerId: string, tier: string): Promise<boolean> {
    const now = new Date();
    const certs = await this.certificationsRepo.find({
      where: { caretaker: { id: caretakerId }, tier: tier as any, status: 'active' },
    });
    return certs.some((c) => !c.expires_at || c.expires_at > now);
  }

  /**
   * Used by the daily scheduled job (Step 4) — finds every caretaker with
   * at least one expired certification who is currently online, and flips
   * them offline.
   */
  async findOnlineCaretakersWithExpiredCerts(): Promise<Caretaker[]> {
    const now = new Date();
    const expiredCerts = await this.certificationsRepo
      .createQueryBuilder('cert')
      .where('cert.expires_at IS NOT NULL AND cert.expires_at < :now', { now })
      .getMany();

    const caretakerIds = [...new Set(expiredCerts.map((c) => (c as any).caretakerId))];
    if (caretakerIds.length === 0) return [];

    return this.caretakersRepo.find({
      where: { id: caretakerIds as any, current_status: AvailabilityStatus.ONLINE },
    });
  }
}