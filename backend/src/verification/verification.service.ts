import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { VerificationDocument, DocumentType } from './entities/document.entity';
import { VerificationStatus } from './entities/reference-check.entity';
import { CreateDocumentDto } from './dto/create-document.dto';

export interface PendingItem {
  kind: 'document';
  id: string;
  caretaker_id: string;
  caretaker_name: string | null;
  caretaker_phone: string | null;
  document_type: DocumentType;
  storage_uri: string;
  status: VerificationStatus;
  created_at: string;
}

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerificationDocument) private documentsRepo: Repository<VerificationDocument>,
  ) {}

  createDocument(dto: CreateDocumentDto) {
    const doc = this.documentsRepo.create({
      caretaker: { id: dto.caretaker_id } as any,
      document_type: dto.document_type,
      storage_uri: dto.storage_uri,
      file_data: dto.file_data ? Buffer.from(dto.file_data, 'base64') : undefined,
      file_name: dto.file_name ?? undefined,
      mime_type: dto.mime_type ?? undefined,
    } as DeepPartial<VerificationDocument>);
    return this.documentsRepo.save(doc);
  }

  async reviewDocument(id: string, status: VerificationStatus, reviewerAccountId: string) {
    const doc = await this.documentsRepo.findOne({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');
    doc.status = status;
    doc.verified_by = { id: reviewerAccountId } as any;
    doc.verified_at = new Date();
    return this.documentsRepo.save(doc);
  }

  listForCaretaker(caretakerId: string) {
    return this.documentsRepo.find({ where: { caretaker: { id: caretakerId } } });
  }

  async getDocument(id: string): Promise<VerificationDocument | null> {
    return this.documentsRepo.findOne({ where: { id } });
  }

  /**
   * Ops queue: every pending (or filtered) document and reference check,
   * joined to caretaker + account so the ops UI can render a single list
   * without the client needing to know each caretakerId upfront.
   */
  async findPending(statusFilter?: VerificationStatus): Promise<PendingItem[]> {
    const status = statusFilter ?? VerificationStatus.PENDING;

    const docRows = await this.documentsRepo
      .createQueryBuilder('d')
      .innerJoin('d.caretaker', 'c')
      .innerJoin('c.account', 'a')
      .where('d.status::text = :status', { status: status.toString() })
      .select([
        'd.id AS id',
        'd.document_type AS document_type',
        'd.storage_uri AS storage_uri',
        'd.status AS status',
        'd.created_at AS created_at',
        'c.id AS caretaker_id',
        'a.full_name AS caretaker_name',
        'a.phone_number AS caretaker_phone',
      ])
      .orderBy('d.created_at', 'ASC')
      .getRawMany();

    const docItems: PendingItem[] = docRows.map((row) => ({
      kind: 'document' as const,
      id: row.id,
      caretaker_id: row.caretaker_id,
      caretaker_name: row.caretaker_name,
      caretaker_phone: row.caretaker_phone,
      document_type: row.document_type as DocumentType,
      storage_uri: row.storage_uri,
      status: row.status as VerificationStatus,
      created_at: row.created_at,
    }));

    return docItems;
  }

  /**
   * The gating check itself, exposed here so CaretakersService can call it
   * without a circular module dependency (Verification -> Caretakers would
   * be the wrong direction; Caretakers -> Verification is fine).
   */
  async allVerificationsCleared(caretakerId: string): Promise<{ cleared: boolean; missing: string[] }> {
    const docs = await this.documentsRepo.find({ where: { caretaker: { id: caretakerId } } });

    const missing: string[] = [];

    const aadhaarCleared = docs.some((d) => d.document_type === 'aadhaar' && d.status === VerificationStatus.CLEARED);
    if (!aadhaarCleared) missing.push('aadhaar');

    const policeCleared = docs.some((d) => d.document_type === 'police_check' && d.status === VerificationStatus.CLEARED);
    if (!policeCleared) missing.push('police_check');

    return { cleared: missing.length === 0, missing };
  }
}