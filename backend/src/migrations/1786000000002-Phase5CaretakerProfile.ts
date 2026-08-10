import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase5CaretakerProfile1786000000002 implements MigrationInterface {
    name = 'Phase5CaretakerProfile1786000000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "age" integer`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "gender" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "preferred_language" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "address" text`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "profile_photo_url" text`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "emergency_contact_name" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "emergency_contact_relationship" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "emergency_contact_phone" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "secondary_emergency_contact_name" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "secondary_emergency_contact_phone" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "highest_education" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "certifications" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "first_aid_certified" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "cpr_certified" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "nursing_qualification" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "other_training" text`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "experience_details" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "previous_employers" text`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "previous_responsibilities" text`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "hospital_experience" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "home_care_experience" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "elderly_care_experience" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "post_treatment_experience" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "care_skills" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "additional_skills" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "availability" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "availability_type" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "one_time_jobs" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "recurring_jobs" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "day_shift" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "night_shift" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "max_hours_per_day" integer`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "languages" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "care_preferences" jsonb`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" ADD "recipient_gender_preference" character varying(20)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "recipient_gender_preference"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "care_preferences"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "languages"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "max_hours_per_day"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "night_shift"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "day_shift"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "recurring_jobs"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "one_time_jobs"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "availability_type"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "availability"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "additional_skills"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "care_skills"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "post_treatment_experience"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "elderly_care_experience"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "home_care_experience"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "hospital_experience"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "previous_responsibilities"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "previous_employers"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "experience_details"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "other_training"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "nursing_qualification"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "cpr_certified"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "first_aid_certified"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "certifications"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "highest_education"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "secondary_emergency_contact_phone"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "secondary_emergency_contact_name"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "emergency_contact_phone"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "emergency_contact_relationship"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "emergency_contact_name"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "profile_photo_url"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "address"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "preferred_language"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "gender"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."caretakers" DROP COLUMN "age"`);
    }
}
