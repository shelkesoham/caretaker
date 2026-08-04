import { Body, Controller, Param, Patch, Req } from '@nestjs/common';
import { DispatchService } from './dispatch.service';
import { RespondToOfferDto } from './dto/respond-to-offer.dto';
import { Audited } from '../auth/decorators/audited.decorator';

@Controller('dispatch')
export class DispatchController {
  constructor(private dispatchService: DispatchService) {}

  @Patch(':attemptId/respond')
  @Audited('dispatch_attempt')
  respond(@Param('attemptId') attemptId: string, @Body() dto: RespondToOfferDto, @Req() req: any) {
    return this.dispatchService.respond(attemptId, dto.response, req.user.sub);
  }
}