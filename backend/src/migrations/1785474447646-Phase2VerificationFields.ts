import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase2VerificationFields1785474447646 implements MigrationInterface {
    name = 'Phase2VerificationFields1785474447646'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "caretaker"."certifications" ADD "issuing_body" character varying(255)`);
        await queryRunner.query(`CREATE TYPE "verification"."reference_checks_status_enum" AS ENUM('pending', 'cleared', 'failed')`);
        await queryRunner.query(`ALTER TABLE "verification"."reference_checks" ADD "status" "verification"."reference_checks_status_enum" NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`ALTER TABLE "billing"."payments" ALTER COLUMN "platform_take_rate" SET DEFAULT '0.18'`);
        await queryRunner.query(`ALTER TABLE "billing"."subscriptions" ALTER COLUMN "discount_pct" SET DEFAULT '0.12'`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "document_type"`);
        await queryRunner.query(`CREATE TYPE "verification"."documents_document_type_enum" AS ENUM('aadhaar', 'police_check')`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "document_type" "verification"."documents_document_type_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "status"`);
        await queryRunner.query(`CREATE TYPE "verification"."documents_status_enum" AS ENUM('pending', 'cleared', 'failed')`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "status" "verification"."documents_status_enum" NOT NULL DEFAULT 'pending'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "verification"."documents_status_enum"`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "status" character varying(20) NOT NULL DEFAULT 'pending'`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "document_type"`);
        await queryRunner.query(`DROP TYPE "verification"."documents_document_type_enum"`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "document_type" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "billing"."subscriptions" ALTER COLUMN "discount_pct" SET DEFAULT 0.12`);
        await queryRunner.query(`ALTER TABLE "billing"."payments" ALTER COLUMN "platform_take_rate" SET DEFAULT 0.18`);
        await queryRunner.query(`ALTER TABLE "verification"."reference_checks" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "verification"."reference_checks_status_enum"`);
        await queryRunner.query(`ALTER TABLE "caretaker"."certifications" DROP COLUMN "issuing_body"`);
    }

}
