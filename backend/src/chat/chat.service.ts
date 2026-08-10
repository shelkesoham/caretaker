import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { StartConversationDto } from './dto/start-conversation.dto';
import { ChatSenderRole } from './entities/chat-message.entity';

@Injectable()
export class ChatService {
  constructor(private readonly dataSource: DataSource) {}

  // ---------------------------------------------------------------------------
  // Shared helpers
  // ---------------------------------------------------------------------------

  /** Confirms the recipient belongs to the logged-in family account. */
  private async assertRecipientOwnedByFamily(
    familyAccountId: string,
    recipientId: string,
  ) {
    const [row] = await this.dataSource.query(
      `SELECT cr.id
         FROM care_seeker.care_recipients cr
         JOIN care_seeker.seekers s ON s.id = cr.seeker_id
        WHERE cr.id = $1 AND s.account_id = $2`,
      [recipientId, familyAccountId],
    );
    if (!row) {
      throw new ForbiddenException('That care recipient is not on your account');
    }
  }

  /** Confirms the conversation belongs to the logged-in family account. */
  private async assertConversationOwnedByFamily(
    familyAccountId: string,
    conversationId: string,
  ) {
    const [row] = await this.dataSource.query(
      `SELECT id FROM ops.chat_conversations
        WHERE id = $1 AND family_account_id = $2`,
      [conversationId, familyAccountId],
    );
    if (!row) throw new NotFoundException('Conversation not found');
  }

  /** Returns one conversation with recipient / caretaker / family names resolved. */
  private async getConversationMeta(conversationId: string) {
    const [meta] = await this.dataSource.query(
      `SELECT conv.id, conv.status, conv.subject,
              conv.care_recipient_id, conv.caretaker_id, conv.family_account_id,
              conv.created_at, conv.last_message_at,
              cr.full_name AS care_recipient_name,
              cr.profile_photo_url AS care_recipient_photo,
              ca.full_name AS caretaker_name,
              c.profile_photo_url AS caretaker_photo,
              fa.full_name AS family_name,
              fa.phone_number AS family_phone
         FROM ops.chat_conversations conv
         LEFT JOIN care_seeker.care_recipients cr ON cr.id = conv.care_recipient_id
         LEFT JOIN caretaker.caretakers c ON c.id = conv.caretaker_id
         LEFT JOIN identity.accounts ca ON ca.id = c.account_id
         LEFT JOIN identity.accounts fa ON fa.id = conv.family_account_id
        WHERE conv.id = $1`,
      [conversationId],
    );
    if (!meta) throw new NotFoundException('Conversation not found');
    return meta;
  }

  private getMessages(conversationId: string) {
    return this.dataSource.query(
      `SELECT m.id, m.conversation_id, m.sender_account_id, m.sender_role,
              m.body, m.created_at
         FROM ops.chat_messages m
        WHERE m.conversation_id = $1
        ORDER BY m.created_at ASC`,
      [conversationId],
    );
  }

  private async insertMessage(
    conversationId: string,
    senderAccountId: string,
    senderRole: ChatSenderRole,
    body: string,
  ) {
    const trimmed = body.trim();
    if (!trimmed) throw new BadRequestException('Message cannot be empty');

    return this.dataSource.transaction(async (manager) => {
      const [message] = await manager.query(
        `INSERT INTO ops.chat_messages
           (conversation_id, sender_account_id, sender_role, body)
         VALUES ($1, $2, $3, $4)
         RETURNING id, conversation_id, sender_account_id, sender_role, body, created_at`,
        [conversationId, senderAccountId, senderRole, trimmed],
      );
      // Bump the thread and mark the sender's own side as read.
      await manager.query(
        `UPDATE ops.chat_conversations
            SET last_message_at = now(),
                status = 'open',
                family_last_read_at = CASE WHEN $2 = 'family' THEN now() ELSE family_last_read_at END,
                admin_last_read_at  = CASE WHEN $2 = 'admin'  THEN now() ELSE admin_last_read_at END
          WHERE id = $1`,
        [conversationId, senderRole],
      );
      return message;
    });
  }

  // ---------------------------------------------------------------------------
  // Family side (care_seeker)
  // ---------------------------------------------------------------------------

  /** Caretakers this family has had a booking with for the given recipient. */
  async listCaretakersForRecipient(familyAccountId: string, recipientId: string) {
    await this.assertRecipientOwnedByFamily(familyAccountId, recipientId);
    return this.dataSource.query(
      `SELECT c.id AS caretaker_id,
              a.full_name AS caretaker_name,
              c.profile_photo_url AS caretaker_photo,
              MAX(b.created_at) AS last_booking_at
         FROM ops.bookings b
         JOIN caretaker.caretakers c ON c.id = b.caretaker_id
         JOIN identity.accounts a ON a.id = c.account_id
        WHERE b.care_recipient_id = $1 AND b.caretaker_id IS NOT NULL
        GROUP BY c.id, a.full_name, c.profile_photo_url
        ORDER BY last_booking_at DESC`,
      [recipientId],
    );
  }

  async startConversation(familyAccountId: string, dto: StartConversationDto) {
    await this.assertRecipientOwnedByFamily(familyAccountId, dto.care_recipient_id);

    const [hadBooking] = await this.dataSource.query(
      `SELECT 1 FROM ops.bookings
        WHERE care_recipient_id = $1 AND caretaker_id = $2
        LIMIT 1`,
      [dto.care_recipient_id, dto.caretaker_id],
    );
    if (!hadBooking) {
      throw new BadRequestException(
        'You can only message admin about a caretaker who has cared for this recipient',
      );
    }

    // One thread per (recipient, caretaker): reuse if it already exists.
    const [existing] = await this.dataSource.query(
      `SELECT id FROM ops.chat_conversations
        WHERE care_recipient_id = $1 AND caretaker_id = $2`,
      [dto.care_recipient_id, dto.caretaker_id],
    );
    if (existing) return this.getConversationMeta(existing.id);

    const [created] = await this.dataSource.query(
      `INSERT INTO ops.chat_conversations
         (care_recipient_id, caretaker_id, family_account_id, subject)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [dto.care_recipient_id, dto.caretaker_id, familyAccountId, dto.subject ?? null],
    );
    return this.getConversationMeta(created.id);
  }

  async listMyConversations(familyAccountId: string) {
    return this.dataSource.query(
      `SELECT conv.id, conv.status, conv.subject,
              conv.care_recipient_id, conv.caretaker_id,
              conv.created_at, conv.last_message_at,
              cr.full_name AS care_recipient_name,
              cr.profile_photo_url AS care_recipient_photo,
              ca.full_name AS caretaker_name,
              lm.body AS last_message_body,
              lm.sender_role AS last_message_sender_role,
              COALESCE(u.unread, 0)::int AS unread_count
         FROM ops.chat_conversations conv
         LEFT JOIN care_seeker.care_recipients cr ON cr.id = conv.care_recipient_id
         LEFT JOIN caretaker.caretakers c ON c.id = conv.caretaker_id
         LEFT JOIN identity.accounts ca ON ca.id = c.account_id
         LEFT JOIN LATERAL (
           SELECT body, sender_role FROM ops.chat_messages m
            WHERE m.conversation_id = conv.id
            ORDER BY m.created_at DESC LIMIT 1
         ) lm ON true
         LEFT JOIN LATERAL (
           SELECT COUNT(*) AS unread FROM ops.chat_messages m
            WHERE m.conversation_id = conv.id AND m.sender_role = 'admin'
              AND (conv.family_last_read_at IS NULL OR m.created_at > conv.family_last_read_at)
         ) u ON true
        WHERE conv.family_account_id = $1
        ORDER BY conv.last_message_at DESC NULLS LAST, conv.created_at DESC`,
      [familyAccountId],
    );
  }

  async getConversationForFamily(familyAccountId: string, conversationId: string) {
    await this.assertConversationOwnedByFamily(familyAccountId, conversationId);
    const [conversation, messages] = await Promise.all([
      this.getConversationMeta(conversationId),
      this.getMessages(conversationId),
    ]);
    await this.dataSource.query(
      `UPDATE ops.chat_conversations SET family_last_read_at = now() WHERE id = $1`,
      [conversationId],
    );
    return { conversation, messages };
  }

  async postMessageAsFamily(
    familyAccountId: string,
    conversationId: string,
    body: string,
  ) {
    await this.assertConversationOwnedByFamily(familyAccountId, conversationId);
    return this.insertMessage(conversationId, familyAccountId, 'family', body);
  }

  // ---------------------------------------------------------------------------
  // Admin side (ops)
  // ---------------------------------------------------------------------------

  async listAllConversations(search = '') {
    return this.dataSource.query(
      `SELECT conv.id, conv.status, conv.subject,
              conv.care_recipient_id, conv.caretaker_id,
              conv.created_at, conv.last_message_at,
              cr.full_name AS care_recipient_name,
              cr.profile_photo_url AS care_recipient_photo,
              ca.full_name AS caretaker_name,
              fa.full_name AS family_name,
              lm.body AS last_message_body,
              lm.sender_role AS last_message_sender_role,
              COALESCE(u.unread, 0)::int AS unread_count
         FROM ops.chat_conversations conv
         LEFT JOIN care_seeker.care_recipients cr ON cr.id = conv.care_recipient_id
         LEFT JOIN caretaker.caretakers c ON c.id = conv.caretaker_id
         LEFT JOIN identity.accounts ca ON ca.id = c.account_id
         LEFT JOIN identity.accounts fa ON fa.id = conv.family_account_id
         LEFT JOIN LATERAL (
           SELECT body, sender_role FROM ops.chat_messages m
            WHERE m.conversation_id = conv.id
            ORDER BY m.created_at DESC LIMIT 1
         ) lm ON true
         LEFT JOIN LATERAL (
           SELECT COUNT(*) AS unread FROM ops.chat_messages m
            WHERE m.conversation_id = conv.id AND m.sender_role = 'family'
              AND (conv.admin_last_read_at IS NULL OR m.created_at > conv.admin_last_read_at)
         ) u ON true
        WHERE ($1 = ''
               OR cr.full_name ILIKE '%' || $1 || '%'
               OR ca.full_name ILIKE '%' || $1 || '%'
               OR fa.full_name ILIKE '%' || $1 || '%')
        ORDER BY conv.last_message_at DESC NULLS LAST, conv.created_at DESC`,
      [search.trim()],
    );
  }

  async getConversationForAdmin(conversationId: string) {
    const [conversation, messages] = await Promise.all([
      this.getConversationMeta(conversationId),
      this.getMessages(conversationId),
    ]);
    await this.dataSource.query(
      `UPDATE ops.chat_conversations SET admin_last_read_at = now() WHERE id = $1`,
      [conversationId],
    );
    return { conversation, messages };
  }

  async postMessageAsAdmin(
    adminAccountId: string,
    conversationId: string,
    body: string,
  ) {
    await this.getConversationMeta(conversationId); // 404s if missing
    return this.insertMessage(conversationId, adminAccountId, 'admin', body);
  }
}
