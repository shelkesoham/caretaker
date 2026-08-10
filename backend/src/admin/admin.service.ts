import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CaretakerAdminAction } from './dto/update-caretaker-admin-status.dto';

@Injectable()
export class AdminService {
  constructor(private readonly dataSource: DataSource) {}

  async getDashboard() {
    const [counts] = await this.dataSource.query(`
      SELECT
        (SELECT COUNT(*)::int FROM identity.accounts) AS total_users,
        (SELECT COUNT(*)::int FROM caretaker.caretakers) AS total_caretakers,
        (SELECT COUNT(DISTINCT caretaker_id)::int
           FROM (
             SELECT caretaker_id FROM verification.documents WHERE status = 'pending'
             UNION ALL
             SELECT caretaker_id FROM verification.reference_checks WHERE status = 'pending'
           ) pending) AS pending_verification,
        (SELECT COUNT(*)::int FROM caretaker.caretakers WHERE is_verified = true) AS approved_caretakers,
        (SELECT COUNT(DISTINCT caretaker_id)::int
           FROM (
             SELECT caretaker_id FROM verification.documents WHERE status = 'failed'
             UNION ALL
             SELECT caretaker_id FROM verification.reference_checks WHERE status = 'failed'
           ) rejected) AS rejected_caretakers,
        (SELECT COUNT(*)::int FROM ops.bookings
          WHERE status IN ('requested', 'matching', 'matched', 'en_route', 'in_progress')) AS active_bookings,
        (SELECT COUNT(*)::int FROM ops.bookings WHERE status = 'completed') AS completed_bookings,
        (SELECT COUNT(*)::int FROM ops.bookings WHERE status = 'cancelled') AS cancelled_bookings
    `);

    const bookingTrend = await this.dataSource.query(`
      SELECT days.day::date AS date, COUNT(b.id)::int AS bookings
      FROM generate_series(
        CURRENT_DATE - INTERVAL '13 days',
        CURRENT_DATE,
        INTERVAL '1 day'
      ) days(day)
      LEFT JOIN ops.bookings b ON b.created_at::date = days.day::date
      GROUP BY days.day
      ORDER BY days.day
    `);

    const recentRegistrations = await this.dataSource.query(`
      SELECT c.id, a.full_name, a.phone_number, c.is_verified,
             a.status AS account_status, c.created_at
      FROM caretaker.caretakers c
      JOIN identity.accounts a ON a.id = c.account_id
      ORDER BY c.created_at DESC
      LIMIT 6
    `);

    const recentBookings = await this.dataSource.query(`
      SELECT b.id, b.status, b.booking_type, b.created_at,
             cr.full_name AS care_recipient_name,
             ca.full_name AS caretaker_name
      FROM ops.bookings b
      LEFT JOIN care_seeker.care_recipients cr ON cr.id = b.care_recipient_id
      LEFT JOIN caretaker.caretakers c ON c.id = b.caretaker_id
      LEFT JOIN identity.accounts ca ON ca.id = c.account_id
      ORDER BY b.created_at DESC
      LIMIT 6
    `);

    return {
      counts,
      booking_trend: bookingTrend,
      recent_registrations: recentRegistrations,
      recent_bookings: recentBookings,
    };
  }

  async listCaretakers(status: string, search: string) {
    const allowedStatuses = new Set([
      'all',
      'pending',
      'approved',
      'rejected',
      'suspended',
      'inactive',
    ]);
    if (!allowedStatuses.has(status)) {
      throw new BadRequestException('Unknown caretaker status filter');
    }

    const rows = await this.dataSource.query(
      `WITH verification_summary AS (
         SELECT caretaker_id,
                BOOL_OR(status = 'pending') AS has_pending,
                BOOL_OR(status = 'failed') AS has_failed
         FROM (
           SELECT caretaker_id, status::text FROM verification.documents
           UNION ALL
           SELECT caretaker_id, status::text FROM verification.reference_checks
         ) checks
         GROUP BY caretaker_id
       ), completed_jobs AS (
         SELECT caretaker_id, COUNT(*)::int AS count
         FROM ops.bookings
         WHERE status = 'completed' AND caretaker_id IS NOT NULL
         GROUP BY caretaker_id
       )
       SELECT c.id, a.full_name, a.phone_number, a.email, a.status AS account_status,
              c.current_status, c.current_tier, c.is_verified, c.overall_rating,
              c.years_experience, c.created_at,
              COALESCE(v.has_pending, false) AS has_pending,
              COALESCE(v.has_failed, false) AS has_failed,
              COALESCE(j.count, 0) AS completed_jobs,
              CASE
                WHEN a.status = 'suspended' THEN 'suspended'
                WHEN a.status = 'inactive' THEN 'inactive'
                WHEN COALESCE(v.has_failed, false) THEN 'rejected'
                WHEN c.is_verified THEN 'approved'
                ELSE 'pending'
              END AS management_status
       FROM caretaker.caretakers c
       JOIN identity.accounts a ON a.id = c.account_id
       LEFT JOIN verification_summary v ON v.caretaker_id = c.id
       LEFT JOIN completed_jobs j ON j.caretaker_id = c.id
       WHERE ($1 = 'all' OR CASE
                WHEN a.status = 'suspended' THEN 'suspended'
                WHEN a.status = 'inactive' THEN 'inactive'
                WHEN COALESCE(v.has_failed, false) THEN 'rejected'
                WHEN c.is_verified THEN 'approved'
                ELSE 'pending'
              END = $1)
         AND ($2 = '' OR a.full_name ILIKE '%' || $2 || '%'
              OR a.phone_number ILIKE '%' || $2 || '%'
              OR COALESCE(a.email, '') ILIKE '%' || $2 || '%')
       ORDER BY c.created_at DESC`,
      [status, search.trim()],
    );

    return rows;
  }

  async getCaretakerDetail(caretakerId: string) {
    const [profile] = await this.dataSource.query(
      `SELECT c.*, a.id AS account_id, a.full_name, a.phone_number, a.email,
              a.status AS account_status, a.city
       FROM caretaker.caretakers c
       JOIN identity.accounts a ON a.id = c.account_id
       WHERE c.id = $1`,
      [caretakerId],
    );
    if (!profile) throw new NotFoundException('Caretaker not found');

    const [documents, ratings, completedJobs, complaints] = await Promise.all([
      this.dataSource.query(
        `SELECT id, document_type, status, file_name, storage_uri, verified_at,
                next_review_due, created_at
         FROM verification.documents WHERE caretaker_id = $1
         ORDER BY created_at DESC`,
        [caretakerId],
      ),
      this.dataSource.query(
        `SELECT id, punctuality_score, competence_score, communication_score,
                dignity_respect_score,
                comment, created_at
         FROM ops.ratings WHERE caretaker_id = $1
         ORDER BY created_at DESC LIMIT 20`,
        [caretakerId],
      ),
      this.dataSource.query(
        `SELECT b.id, b.booking_type, b.session_start, b.session_end, b.created_at,
                cr.full_name AS care_recipient_name
         FROM ops.bookings b
         LEFT JOIN care_seeker.care_recipients cr ON cr.id = b.care_recipient_id
         WHERE b.caretaker_id = $1 AND b.status = 'completed'
         ORDER BY b.session_end DESC NULLS LAST LIMIT 20`,
        [caretakerId],
      ),
      this.dataSource.query(
        `SELECT i.id, i.category, i.severity, i.status, i.description,
                i.reported_at AS created_at
         FROM ops.incidents i
         JOIN ops.bookings b ON b.id = i.booking_id
         WHERE b.caretaker_id = $1 AND i.category = 'complaint'
         ORDER BY i.reported_at DESC LIMIT 20`,
        [caretakerId],
      ),
    ]);

    const {
      account_id: accountId,
      full_name: fullName,
      phone_number: phoneNumber,
      email,
      account_status: accountStatus,
      city,
      ...caretaker
    } = profile;

    return {
      ...caretaker,
      account: {
        id: accountId,
        full_name: fullName,
        phone_number: phoneNumber,
        email,
        status: accountStatus,
        city,
      },
      documents,
      ratings,
      completed_jobs: completedJobs,
      complaints,
    };
  }

  async updateCaretakerProfile(
    caretakerId: string,
    input: Record<string, unknown>,
  ) {
    const [existing] = await this.dataSource.query(
      `SELECT account_id FROM caretaker.caretakers WHERE id = $1`,
      [caretakerId],
    );
    if (!existing) throw new NotFoundException('Caretaker not found');

    const fullName = typeof input.full_name === 'string' ? input.full_name.trim() : null;
    if (fullName) {
      await this.dataSource.query(
        `UPDATE identity.accounts SET full_name = $2 WHERE id = $1`,
        [existing.account_id, fullName],
      );
    }

    await this.dataSource.query(
      `UPDATE caretaker.caretakers SET
         bio = COALESCE($2, bio),
         years_experience = COALESCE($3, years_experience),
         address = COALESCE($4, address),
         preferred_language = COALESCE($5, preferred_language)
       WHERE id = $1`,
      [
        caretakerId,
        typeof input.bio === 'string' ? input.bio : null,
        typeof input.years_experience === 'number' ? input.years_experience : null,
        typeof input.address === 'string' ? input.address : null,
        typeof input.preferred_language === 'string'
          ? input.preferred_language
          : null,
      ],
    );
    return this.getCaretakerDetail(caretakerId);
  }

  async updateCaretakerStatus(
    caretakerId: string,
    action: CaretakerAdminAction,
    reviewerAccountId: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const [caretaker] = await manager.query(
        `SELECT c.id, c.account_id FROM caretaker.caretakers c WHERE c.id = $1`,
        [caretakerId],
      );
      if (!caretaker) throw new NotFoundException('Caretaker not found');

      if (action === CaretakerAdminAction.APPROVE) {
        await manager.query(
          `UPDATE verification.documents
           SET status = 'cleared', verified_by = $2, verified_at = now()
           WHERE caretaker_id = $1 AND status = 'pending'`,
          [caretakerId, reviewerAccountId],
        );
        await manager.query(
          `UPDATE verification.reference_checks
           SET status = 'cleared', contacted_at = COALESCE(contacted_at, now())
           WHERE caretaker_id = $1 AND status = 'pending'`,
          [caretakerId],
        );
        const [checks] = await manager.query(
          `SELECT
             EXISTS (SELECT 1 FROM verification.documents WHERE caretaker_id = $1 AND document_type = 'aadhaar' AND status = 'cleared') AS aadhaar,
             EXISTS (SELECT 1 FROM verification.documents WHERE caretaker_id = $1 AND document_type = 'police_check' AND status = 'cleared') AS police_check,
             EXISTS (SELECT 1 FROM verification.reference_checks WHERE caretaker_id = $1 AND status = 'cleared') AS reference`,
          [caretakerId],
        );
        if (!checks.aadhaar || !checks.police_check || !checks.reference) {
          throw new BadRequestException(
            'Aadhaar, police verification, and a reference are required before approval',
          );
        }
        await manager.query(
          `UPDATE caretaker.caretakers SET is_verified = true WHERE id = $1`,
          [caretakerId],
        );
        await manager.query(
          `UPDATE identity.accounts SET status = 'active' WHERE id = $1`,
          [caretaker.account_id],
        );
      }

      if (action === CaretakerAdminAction.REJECT) {
        await manager.query(
          `UPDATE verification.documents SET status = 'failed', verified_by = $2,
             verified_at = now() WHERE caretaker_id = $1 AND status = 'pending'`,
          [caretakerId, reviewerAccountId],
        );
        await manager.query(
          `UPDATE verification.reference_checks SET status = 'failed',
             contacted_at = COALESCE(contacted_at, now())
           WHERE caretaker_id = $1 AND status = 'pending'`,
          [caretakerId],
        );
        await manager.query(
          `UPDATE caretaker.caretakers
           SET is_verified = false, current_status = 'offline' WHERE id = $1`,
          [caretakerId],
        );
      }

      if (action === CaretakerAdminAction.SUSPEND) {
        await manager.query(
          `UPDATE identity.accounts SET status = 'suspended' WHERE id = $1`,
          [caretaker.account_id],
        );
        await manager.query(
          `UPDATE caretaker.caretakers SET current_status = 'offline' WHERE id = $1`,
          [caretakerId],
        );
      }

      if (action === CaretakerAdminAction.MARK_INACTIVE) {
        await manager.query(
          `UPDATE identity.accounts SET status = 'inactive' WHERE id = $1`,
          [caretaker.account_id],
        );
        await manager.query(
          `UPDATE caretaker.caretakers SET current_status = 'offline' WHERE id = $1`,
          [caretakerId],
        );
      }

      if (action === CaretakerAdminAction.REACTIVATE) {
        await manager.query(
          `UPDATE identity.accounts SET status = 'active' WHERE id = $1`,
          [caretaker.account_id],
        );
      }

      const [updated] = await manager.query(
        `SELECT c.id, c.is_verified, c.current_status, a.status AS account_status
         FROM caretaker.caretakers c
         JOIN identity.accounts a ON a.id = c.account_id
         WHERE c.id = $1`,
        [caretakerId],
      );
      return updated;
    });
  }
}
