import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase5RecipientDetails1786000000001 implements MigrationInterface {
    name = 'Phase5RecipientDetails1786000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "age" integer`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "gender" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "profile_photo_url" text`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "preferred_language" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "emergency_contact_name" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "emergency_contact_phone" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "emergency_contact_relationship" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "secondary_emergency_contact_name" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "secondary_emergency_contact_phone" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "preferred_hospital" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "care_requirements" jsonb`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "special_instructions" text`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "food_preferences" jsonb`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "home_info" jsonb`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" ADD "caretaker_preferences" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "caretaker_preferences"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "home_info"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "food_preferences"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "special_instructions"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "care_requirements"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "preferred_hospital"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "secondary_emergency_contact_phone"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "secondary_emergency_contact_name"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "emergency_contact_relationship"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "emergency_contact_phone"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "emergency_contact_name"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "preferred_language"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "profile_photo_url"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "gender"`);
        await queryRunner.query(`ALTER TABLE "care_seeker"."care_recipients" DROP COLUMN "age"`);
    }
}
