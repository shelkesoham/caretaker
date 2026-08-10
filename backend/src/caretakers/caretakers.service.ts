import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Caretaker, AvailabilityStatus, CaretakerTier } from './entities/caretaker.entity';
import { Certification } from './entities/certification.entity';
import { VerificationService } from '../verification/verification.service';

export interface NearbyCaretaker {
  id: string;
  current_tier: string;
  distance_meters: number;
}

/**
 * Public-safe trust summary. Booleans and dates only — never document
 * contents, storage URIs, or reviewer identities. This is what a family
 * member is allowed to see about a caretaker's verification state, and
 * it's deliberately a different shape from what ops sees via
 * GET /verification/caretakers/:caretakerId.
 */
export interface CaretakerTrustSummary {
  caretaker_id: string;
  full_name: string;
  is_verified: boolean;
  aadhaar_verified: boolean;
  police_check_verified: boolean;
  tier: string;
  certification_valid_until: Date | null;
  years_experience: number | null;
  overall_rating: number | null;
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
   * Maps the JWT's account.id to the caretaker row keyed by it, creating
   * the row on first call. Mirrors CareSeekerService.getOrCreateMySeeker.
   *
   * Auto-creating is safe: a fresh caretaker row is tier 1 and OFFLINE, and
   * updateStatus's gate still blocks it from ever going online until all
   * three verifications clear and a matching certification exists. The row
   * existing just lets a caretaker log in and see their (empty) state.
   */
  async getOrCreateMyCaretaker(accountId: string) {
    let caretaker = await this.caretakersRepo.findOne({
      where: { account: { id: accountId } },
      relations: { account: true },
    });
    if (!caretaker) {
      caretaker = this.caretakersRepo.create({
        account: { id: accountId } as any,
        current_tier: CaretakerTier.TIER_1,
        current_status: AvailabilityStatus.OFFLINE,
      });
      caretaker = await this.caretakersRepo.save(caretaker);
      caretaker = await this.findOne(caretaker.id);
    }
    return caretaker;
  }

  /**
   * The family-facing trust view. Reuses the exact same verification source
   * of truth as the go-online gate (VerificationService), but maps it down
   * to booleans so nothing sensitive crosses the boundary.
   */
  async getTrustSummary(caretakerId: string): Promise<CaretakerTrustSummary> {
    const caretaker = await this.findOne(caretakerId);
    const { cleared, missing } = await this.verificationService.allVerificationsCleared(caretakerId);

    const certValidUntil = await this.latestCertificationExpiryForTier(caretakerId, caretaker.current_tier);
    const hasValidCert = await this.hasUnexpiredCertificationForTier(caretakerId, caretaker.current_tier);

    // is_verified is computed live rather than read off the stored column.
    // That column is a denormalised cache written by updateStatus, so it's
    // stale for any caretaker verified before that write existed, and it can
    // go stale again the moment a certification lapses between go-online and
    // the nightly expiry job. A family member asking "is this person
    // verified" should get the answer as of right now, not as of last login.
    return {
      caretaker_id: caretaker.id,
      full_name: caretaker.account?.full_name ?? null,
      is_verified: cleared && hasValidCert,
      aadhaar_verified: !missing.includes('aadhaar'),
      police_check_verified: !missing.includes('police_check'),
      tier: caretaker.current_tier,
      certification_valid_until: certValidUntil,
      years_experience: caretaker.years_experience ?? null,
      overall_rating: caretaker.overall_rating ?? null,
    } as CaretakerTrustSummary;
  }

  /**
   * The furthest-out expiry among active certifications matching the tier.
   * Null means either no matching cert, or one that never expires.
   */
  private async latestCertificationExpiryForTier(caretakerId: string, tier: string): Promise<Date | null> {
    const now = new Date();
    const certs = await this.certificationsRepo.find({
      where: { caretaker: { id: caretakerId }, tier: tier as any, status: 'active' },
    });
    const unexpired = certs.filter((c) => !c.expires_at || c.expires_at > now);
    if (unexpired.length === 0) return null;
    if (unexpired.some((c) => !c.expires_at)) return null;
    return unexpired.reduce((latest, c) => (c.expires_at > latest ? c.expires_at : latest), unexpired[0].expires_at);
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
    const { cleared, missing } = await this.verificationService.allVerificationsCleared(caretakerId);
    if (!cleared) {
      throw new BadRequestException({
        message: 'Cannot go online — verification incomplete',
        missing_verifications: missing,
      });
    }

    const hasUnexpiredCertForTier = await this.hasUnexpiredCertificationForTier(
      caretakerId,
      caretaker.current_tier,
    );
    if (!hasUnexpiredCertForTier) {
      throw new BadRequestException({
        message:
          'Cannot go online — no unexpired certification matching your current tier',
      });
    }

    // This is the ONLY place in the system that has proven all verifications
    // cleared, so it's the only place is_verified may be set true. Keeps the
    // flag honest.
    caretaker.current_status = AvailabilityStatus.ONLINE;
    caretaker.is_verified = true;
    return this.caretakersRepo.save(caretaker);
  }

  async updateProfile(caretakerId: string, dto: any) {
    const caretaker = await this.findOne(caretakerId);
    const fields = [
      'age', 'gender', 'preferred_language', 'address', 'profile_photo_url',
      'emergency_contact_name', 'emergency_contact_relationship', 'emergency_contact_phone',
      'secondary_emergency_contact_name', 'secondary_emergency_contact_phone',
      'highest_education', 'certifications', 'first_aid_certified', 'cpr_certified',
      'nursing_qualification', 'other_training', 'experience_details', 'previous_employers',
      'previous_responsibilities', 'hospital_experience', 'home_care_experience',
      'elderly_care_experience', 'post_treatment_experience', 'care_skills', 'additional_skills',
      'availability', 'availability_type', 'one_time_jobs', 'recurring_jobs', 'day_shift',
      'night_shift', 'max_hours_per_day', 'languages', 'care_preferences', 'recipient_gender_preference',
      'years_experience', 'bio',
    ];
    for (const field of fields) {
      if (dto[field] !== undefined) {
        (caretaker as any)[field] = dto[field];
      }
    }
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
