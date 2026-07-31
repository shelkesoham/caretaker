import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VerificationDocument } from './entities/document.entity';
import { ReferenceCheck, VerificationStatus } from './entities/reference-check.entity';
import { CreateDocumentDto } from './dto/create-document.dto';
import { CreateReferenceCheckDto } from './dto/create-reference-check.dto';

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerificationDocument) private documentsRepo: Repository<VerificationDocument>,
    @InjectRepository(ReferenceCheck) private referenceChecksRepo: Repository<ReferenceCheck>,
  ) {}

  createDocument(dto: CreateDocumentDto) {
    const doc = this.documentsRepo.create({
      caretaker: { id: dto.caretaker_id } as any,
      document_type: dto.document_type,
      storage_uri: dto.storage_uri,
    });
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

  createReferenceCheck(dto: CreateReferenceCheckDto) {
    const ref = this.referenceChecksRepo.create({
      caretaker: { id: dto.caretaker_id } as any,
      reference_name: dto.reference_name,
      reference_relation: dto.reference_relation,
      reference_phone: dto.reference_phone,
      outcome_notes: dto.outcome_notes,
    });
    return this.referenceChecksRepo.save(ref);
  }

  async reviewReferenceCheck(id: string, status: VerificationStatus, outcomeNotes?: string) {
    const ref = await this.referenceChecksRepo.findOne({ where: { id } });
    if (!ref) throw new NotFoundException('Reference check not found');
    ref.status = status;
    ref.contacted_at = new Date();
    if (outcomeNotes) ref.outcome_notes = outcomeNotes;
    return this.referenceChecksRepo.save(ref);
  }

  listForCaretaker(caretakerId: string) {
    return Promise.all([
      this.documentsRepo.find({ where: { caretaker: { id: caretakerId } } }),
      this.referenceChecksRepo.find({ where: { caretaker: { id: caretakerId } } }),
    ]).then(([documents, referenceChecks]) => ({ documents, referenceChecks }));
  }

  /**
   * The gating check itself, exposed here so CaretakersService can call it
   * without a circular module dependency (Verification -> Caretakers would
   * be the wrong direction; Caretakers -> Verification is fine).
   */
  async allThreeVerificationsCleared(caretakerId: string): Promise<{ cleared: boolean; missing: string[] }> {
    const docs = await this.documentsRepo.find({ where: { caretaker: { id: caretakerId } } });
    const refs = await this.referenceChecksRepo.find({ where: { caretaker: { id: caretakerId } } });

    const missing: string[] = [];

    const aadhaarCleared = docs.some((d) => d.document_type === 'aadhaar' && d.status === VerificationStatus.CLEARED);
    if (!aadhaarCleared) missing.push('aadhaar');

    const policeCleared = docs.some((d) => d.document_type === 'police_check' && d.status === VerificationStatus.CLEARED);
    if (!policeCleared) missing.push('police_check');

    const referenceCleared = refs.some((r) => r.status === VerificationStatus.CLEARED);
    if (!referenceCleared) missing.push('reference');

    return { cleared: missing.length === 0, missing };
  }
}