import { Controller, Get, Req } from '@nestjs/common';
import { CaretakersService } from './caretakers.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { Audited } from '../auth/decorators/audited.decorator';
import { AccountRole } from '../auth/entities/account.entity';

/**
 * Deliberately mounted at 'me', NOT under 'caretakers'. CaretakersController
 * already has a @Get(':id') route, and any literal segment added there has to
 * be declared above it or Nest captures it as an :id param (the same trap the
 * 'nearby' route comments about). Keeping this separate sidesteps the ordering
 * problem entirely, and sits naturally beside CareSeekerController's
 * 'me/seeker'.
 */
@Controller('me')
export class MeController {
  constructor(private caretakersService: CaretakersService) {}

  @Get('caretaker')
  @Roles(AccountRole.CARETAKER)
  @Audited('caretaker')
  getMyCaretaker(@Req() req: any) {
    return this.caretakersService.getOrCreateMyCaretaker(req.user.sub);
  }
}
