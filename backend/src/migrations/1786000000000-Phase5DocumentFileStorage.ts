import { MigrationInterface, QueryRunner } from "typeorm";

export class Phase5DocumentFileStorage1786000000000 implements MigrationInterface {
    name = 'Phase5DocumentFileStorage1786000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "file_data" bytea`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "file_name" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" ADD "mime_type" character varying(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "mime_type"`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "file_name"`);
        await queryRunner.query(`ALTER TABLE "verification"."documents" DROP COLUMN "file_data"`);
    }
}
