import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase5SessionEventType1785995276659 implements MigrationInterface {
    name = 'Phase5SessionEventType1785995276659'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "billing"."payments" ALTER COLUMN "platform_take_rate" SET DEFAULT '0.18'`);
        await queryRunner.query(`ALTER TABLE "billing"."subscriptions" ALTER COLUMN "discount_pct" SET DEFAULT '0.12'`);
        await queryRunner.query(`ALTER TABLE "ops"."session_events" DROP COLUMN "event_type"`);
        await queryRunner.query(`CREATE TYPE "ops"."session_events_event_type_enum" AS ENUM('task_log', 'photo_checkin', 'location_ping')`);
        await queryRunner.query(`ALTER TABLE "ops"."session_events" ADD "event_type" "ops"."session_events_event_type_enum" NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ops"."session_events" DROP COLUMN "event_type"`);
        await queryRunner.query(`DROP TYPE "ops"."session_events_event_type_enum"`);
        await queryRunner.query(`ALTER TABLE "ops"."session_events" ADD "event_type" character varying(30) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "billing"."subscriptions" ALTER COLUMN "discount_pct" SET DEFAULT 0.12`);
        await queryRunner.query(`ALTER TABLE "billing"."payments" ALTER COLUMN "platform_take_rate" SET DEFAULT 0.18`);
    }

}
