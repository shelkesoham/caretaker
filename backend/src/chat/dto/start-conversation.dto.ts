import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class StartConversationDto {
  @IsUUID()
  care_recipient_id: string;

  @IsUUID()
  caretaker_id: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;
}
