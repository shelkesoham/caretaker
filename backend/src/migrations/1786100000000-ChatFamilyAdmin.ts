import { MigrationInterface, QueryRunner } from "typeorm";

export class ChatFamilyAdmin1786100000000 implements MigrationInterface {
    name = 'ChatFamilyAdmin1786100000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ops"."chat_conversations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "status" character varying(20) NOT NULL DEFAULT 'open', "subject" text, "last_message_at" TIMESTAMP WITH TIME ZONE, "family_last_read_at" TIMESTAMP WITH TIME ZONE, "admin_last_read_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "care_recipient_id" uuid NOT NULL, "caretaker_id" uuid, "family_account_id" uuid NOT NULL, CONSTRAINT "UQ_chat_conversations_recipient_caretaker" UNIQUE ("care_recipient_id", "caretaker_id"), CONSTRAINT "PK_chat_conversations" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_chat_conversations_family" ON "ops"."chat_conversations" ("family_account_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_chat_conversations_last_message" ON "ops"."chat_conversations" ("last_message_at")`);
        await queryRunner.query(`CREATE TABLE "ops"."chat_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sender_role" character varying(10) NOT NULL, "body" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "conversation_id" uuid NOT NULL, "sender_account_id" uuid NOT NULL, CONSTRAINT "PK_chat_messages" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_chat_messages_conversation" ON "ops"."chat_messages" ("conversation_id", "created_at")`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_conversations" ADD CONSTRAINT "FK_chat_conversations_recipient" FOREIGN KEY ("care_recipient_id") REFERENCES "care_seeker"."care_recipients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_conversations" ADD CONSTRAINT "FK_chat_conversations_caretaker" FOREIGN KEY ("caretaker_id") REFERENCES "caretaker"."caretakers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_conversations" ADD CONSTRAINT "FK_chat_conversations_family_account" FOREIGN KEY ("family_account_id") REFERENCES "identity"."accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_messages" ADD CONSTRAINT "FK_chat_messages_conversation" FOREIGN KEY ("conversation_id") REFERENCES "ops"."chat_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_messages" ADD CONSTRAINT "FK_chat_messages_sender" FOREIGN KEY ("sender_account_id") REFERENCES "identity"."accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ops"."chat_messages" DROP CONSTRAINT "FK_chat_messages_sender"`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_messages" DROP CONSTRAINT "FK_chat_messages_conversation"`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_conversations" DROP CONSTRAINT "FK_chat_conversations_family_account"`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_conversations" DROP CONSTRAINT "FK_chat_conversations_caretaker"`);
        await queryRunner.query(`ALTER TABLE "ops"."chat_conversations" DROP CONSTRAINT "FK_chat_conversations_recipient"`);
        await queryRunner.query(`DROP INDEX "ops"."IDX_chat_messages_conversation"`);
        await queryRunner.query(`DROP TABLE "ops"."chat_messages"`);
        await queryRunner.query(`DROP INDEX "ops"."IDX_chat_conversations_last_message"`);
        await queryRunner.query(`DROP INDEX "ops"."IDX_chat_conversations_family"`);
        await queryRunner.query(`DROP TABLE "ops"."chat_conversations"`);
    }
}
