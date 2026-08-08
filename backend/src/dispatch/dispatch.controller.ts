import { Body, Controller, Get, Param, Patch, Req } from '@nestjs/common';
import { DispatchService } from './dispatch.service';
import { RespondToOfferDto } from './dto/respond-to-offer.dto';
import { Audited } from '../auth/decorators/audited.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AccountRole } from '../auth/entities/account.entity';

@Controller('dispatch')
export class DispatchController {
  constructor(private dispatchService: DispatchService) {}

  // The caretaker's offer inbox. Scoped to the caller's own account inside
  // the service — there is no way to ask for someone else's offers.
  @Get('offers')
  @Roles(AccountRole.CARETAKER)
  @Audited('dispatch_offers')
  findMyOffers(@Req() req: any) {
    return this.dispatchService.findOpenOffersForAccount(req.user.sub);
  }

  @Patch(':attemptId/respond')
  @Audited('dispatch_attempt')
  respond(@Param('attemptId') attemptId: string, @Body() dto: RespondToOfferDto, @Req() req: any) {
    return this.dispatchService.respond(attemptId, dto.response, req.user.sub);
  }
}