import { IsIn } from 'class-validator';

export class RespondToOfferDto {
  @IsIn(['accept', 'decline'])
  response: 'accept' | 'decline';
}