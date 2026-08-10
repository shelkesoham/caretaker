import { IsUUID, IsEnum, IsString, IsOptional, IsBase64 } from 'class-validator';
import { DocumentType } from '../entities/document.entity';

export class CreateDocumentDto {
  @IsUUID()
  caretaker_id: string;

  @IsEnum(DocumentType)
  document_type: DocumentType;

  @IsString()
  storage_uri: string;

  @IsOptional()
  @IsBase64()
  file_data?: string;

  @IsOptional()
  @IsString()
  file_name?: string;

  @IsOptional()
  @IsString()
  mime_type?: string;
}