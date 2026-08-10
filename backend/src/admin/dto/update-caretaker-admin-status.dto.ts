import { IsEnum } from 'class-validator';

export enum CaretakerAdminAction {
  APPROVE = 'approve',
  REJECT = 'reject',
  SUSPEND = 'suspend',
  REACTIVATE = 'reactivate',
  MARK_INACTIVE = 'mark_inactive',
}

export class UpdateCaretakerAdminStatusDto {
  @IsEnum(CaretakerAdminAction)
  action: CaretakerAdminAction;
}
