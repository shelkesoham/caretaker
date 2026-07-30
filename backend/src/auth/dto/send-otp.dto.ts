import { IsString, Matches, IsEnum } from 'class-validator';
import { AccountRole } from '../entities/account.entity';

export class SendOtpDto {
  @IsString()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'phone must be a valid phone number, e.g. +919999999999' })
  phone: string;

  @IsEnum(AccountRole)
  role: AccountRole;
}