import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { ReviewDocumentDto } from './dto/review-document.dto';
import { ListPendingDto } from './dto/list-pending.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { Audited } from '../auth/decorators/audited.decorator';
import { AccountRole } from '../auth/entities/account.entity';

@Controller('verification')
export class VerificationController {
  constructor(private verificationService: VerificationService) {}

  @Get('pending')
  @Roles(AccountRole.OPS_VERIFICATION)
  @Audited('verification_pending_list')
  findPending(@Query() dto: ListPendingDto) {
    return this.verificationService.findPending(dto.status);
  }

  @Post('documents')
  @Roles(AccountRole.OPS_VERIFICATION, AccountRole.CARETAKER)
  createDocument(@Body() dto: CreateDocumentDto) {
    return this.verificationService.createDocument(dto);
  }

  @Patch('documents/:id/review')
  @Roles(AccountRole.OPS_VERIFICATION)
  @Audited('verification_document')
  reviewDocument(@Param('id') id: string, @Body() dto: ReviewDocumentDto, @Req() req: any) {
    return this.verificationService.reviewDocument(id, dto.status, req.user.sub);
  }

  @Get('caretakers/:caretakerId')
  @Roles(AccountRole.OPS_VERIFICATION, AccountRole.CARETAKER)
  @Audited('caretaker_verification_status')
  listForCaretaker(@Param('caretakerId') caretakerId: string) {
    return this.verificationService.listForCaretaker(caretakerId);
  }
}