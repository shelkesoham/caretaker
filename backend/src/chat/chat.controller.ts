import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { StartConversationDto } from './dto/start-conversation.dto';
import { PostMessageDto } from './dto/post-message.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Audited } from '../auth/decorators/audited.decorator';
import { AccountRole } from '../auth/entities/account.entity';

/** Family-facing chat: a care_seeker messaging admin about a caretaker. */
@Controller('chat')
@Roles(AccountRole.CARE_SEEKER)
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Get('conversations')
  @Audited('chat_conversation_list')
  listMyConversations(@Req() req: any) {
    return this.chatService.listMyConversations(req.user.sub);
  }

  @Get('recipients/:recipientId/caretakers')
  @Audited('chat_recipient_caretakers')
  listCaretakers(@Param('recipientId') recipientId: string, @Req() req: any) {
    return this.chatService.listCaretakersForRecipient(req.user.sub, recipientId);
  }

  @Post('conversations')
  @Audited('chat_conversation')
  startConversation(@Body() dto: StartConversationDto, @Req() req: any) {
    return this.chatService.startConversation(req.user.sub, dto);
  }

  @Get('conversations/:id')
  @Audited('chat_conversation')
  getConversation(@Param('id') id: string, @Req() req: any) {
    return this.chatService.getConversationForFamily(req.user.sub, id);
  }

  @Post('conversations/:id/messages')
  @Audited('chat_message')
  postMessage(
    @Param('id') id: string,
    @Body() dto: PostMessageDto,
    @Req() req: any,
  ) {
    return this.chatService.postMessageAsFamily(req.user.sub, id, dto.body);
  }
}
