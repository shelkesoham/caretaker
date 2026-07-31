import { IsUUID, IsEnum, IsString } from 'class-validator';
import { DocumentType } from '../entities/document.entity';

export class CreateDocumentDto {
  @IsUUID()
  caretaker_id: string;

  @IsEnum(DocumentType)
  document_type: DocumentType;

  @IsString()
  storage_uri: string;
}