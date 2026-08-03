import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase3IncidentsInsurance1785733619590 implements MigrationInterface {
    name = 'Phase3IncidentsInsurance1785733619590'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "billing"."insurance_policies" ADD "caretaker_id" uuid`);
        await queryRunner.query(`ALTER TYPE "ops"."bookings_status_enum" ADD VALUE 'emergency_escalated'`);
        await queryRunner.query(`ALTER TABLE "billing"."subscriptions" ALTER COLUMN "discount_pct" SET DEFAULT '0.12'`);
        await queryRunner.query(`ALTER TABLE "billing"."payments" ALTER COLUMN "platform_take_rate" SET DEFAULT '0.18'`);
        await queryRunner.query(`ALTER TABLE "billing"."insurance_policies" ADD CONSTRAINT "FK_a6edfaf3accf604725659cb286f" FOREIGN KEY ("caretaker_id") REFERENCES "caretaker"."caretakers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "billing"."insurance_policies" DROP CONSTRAINT "FK_a6edfaf3accf604725659cb286f"`);
        await queryRunner.query(`ALTER TABLE "billing"."payments" ALTER COLUMN "platform_take_rate" SET DEFAULT 0.18`);
        await queryRunner.query(`ALTER TABLE "billing"."subscriptions" ALTER COLUMN "discount_pct" SET DEFAULT 0.12`);
        await queryRunner.query(`CREATE TYPE "ops"."bookings_status_enum_old" AS ENUM('requested', 'matching', 'matched', 'no_match_escalated', 'en_route', 'in_progress', 'completed', 'cancelled', 'no_show')`);
        await queryRunner.query(`ALTER TABLE "ops"."bookings" ALTER COLUMN "status" TYPE "ops"."bookings_status_enum_old" USING "status"::"text"::"ops"."bookings_status_enum_old"`);
        await queryRunner.query(`DROP TYPE "ops"."bookings_status_enum"`);
        await queryRunner.query(`ALTER TYPE "ops"."bookings_status_enum_old" RENAME TO "bookings_status_enum"`);
        await queryRunner.query(`ALTER TABLE "billing"."insurance_policies" DROP COLUMN "caretaker_id"`);
    }

}
