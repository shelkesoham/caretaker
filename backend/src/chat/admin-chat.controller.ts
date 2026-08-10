import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { PostMessageDto } from './dto/post-message.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Audited } from '../auth/decorators/audited.decorator';
import { AccountRole } from '../auth/entities/account.entity';

/** Admin-facing chat inbox. Lives under /admin to mirror AdminController's guard. */
@Controller('admin/chats')
@Roles(AccountRole.OPS_VERIFICATION, AccountRole.OPS_SUPERADMIN)
export class AdminChatController {
  constructor(private chatService: ChatService) {}

  @Get()
  @Audited('admin_chat_list')
  listConversations(@Query('search') search = '') {
    return this.chatService.listAllConversations(search);
  }

  @Get(':id')
  @Audited('admin_chat_conversation')
  getConversation(@Param('id') id: string) {
    return this.chatService.getConversationForAdmin(id);
  }

  @Post(':id/messages')
  @Audited('admin_chat_message')
  postMessage(
    @Param('id') id: string,
    @Body() dto: PostMessageDto,
    @Req() req: any,
  ) {
    return this.chatService.postMessageAsAdmin(req.user.sub, id, dto.body);
  }
}
