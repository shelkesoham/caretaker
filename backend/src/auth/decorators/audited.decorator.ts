import { SetMetadata } from '@nestjs/common';

export const AUDITED_KEY = 'audited';
export const Audited = (resourceType: string) => SetMetadata(AUDITED_KEY, resourceType);