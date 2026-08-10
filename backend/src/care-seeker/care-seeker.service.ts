import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { Seeker } from '../auth/entities/seeker.entity';
import { CareRecipient, CareRequirement, FoodPreferences, HomeInfo, CaretakerPreferences } from '../auth/entities/care-recipient.entity';
import { CreateCareRecipientDto } from './dto/create-care-recipient.dto';

@Injectable()
export class CareSeekerService {
  constructor(
    @InjectRepository(Seeker) private seekersRepo: Repository<Seeker>,
    @InjectRepository(CareRecipient) private careRecipientsRepo: Repository<CareRecipient>,
  ) {}

  async getOrCreateMySeeker(accountId: string) {
    let seeker = await this.seekersRepo.findOne({ where: { account: { id: accountId } } });
    if (!seeker) {
      seeker = this.seekersRepo.create({ account: { id: accountId } as any, seeker_type: 'individual' });
      seeker = await this.seekersRepo.save(seeker);
    }
    return seeker;
  }

  async createCareRecipient(accountId: string, dto: CreateCareRecipientDto) {
    const seeker = await this.getOrCreateMySeeker(accountId);
    const recipientData: DeepPartial<CareRecipient> = {
      seeker: { id: seeker.id } as any,
      full_name: dto.full_name,
      age: dto.age,
      relationship_to_seeker: dto.relationship_to_seeker,
      gender: dto.gender,
      profile_photo_url: dto.profile_photo_url,
      preferred_language: dto.preferred_language,
      date_of_birth: dto.date_of_birth ? new Date(dto.date_of_birth) : undefined,
      is_pwd: dto.is_pwd ?? false,
      is_self_consenting: true,
      address_line: dto.address_line,
      city: dto.city,
      emergency_contact_name: dto.emergency_contact_name,
      emergency_contact_phone: dto.emergency_contact_phone,
      emergency_contact_relationship: dto.emergency_contact_relationship,
      secondary_emergency_contact_name: dto.secondary_emergency_contact_name,
      secondary_emergency_contact_phone: dto.secondary_emergency_contact_phone,
      preferred_hospital: dto.preferred_hospital,
      care_requirements: (dto.care_requirements ?? undefined) as CareRequirement[] | undefined,
      special_instructions: dto.special_instructions,
      food_preferences: (dto.food_preferences ?? undefined) as FoodPreferences | undefined,
      home_info: (dto.home_info ?? undefined) as HomeInfo | undefined,
      caretaker_preferences: (dto.caretaker_preferences ?? undefined) as CaretakerPreferences | undefined,
    };
    const recipient = this.careRecipientsRepo.create(recipientData);
    const saved = await this.careRecipientsRepo.save(recipient);

    if (dto.latitude != null && dto.longitude != null) {
      await this.careRecipientsRepo.query(
        `UPDATE care_seeker.care_recipients SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3`,
        [dto.longitude, dto.latitude, saved.id],
      );
    }
    return saved;
  }

  async listMyCareRecipients(accountId: string) {
    const seeker = await this.getOrCreateMySeeker(accountId);
    return this.careRecipientsRepo.find({ where: { seeker: { id: seeker.id } } });
  }

  async updateLocation(id: string, latitude: number, longitude: number) {
    await this.careRecipientsRepo.query(
      `UPDATE care_seeker.care_recipients SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3`,
      [longitude, latitude, id],
    );
    return this.careRecipientsRepo.findOne({ where: { id } });
  }

  async findRecipientById(id: string) {
    return this.careRecipientsRepo.findOne({ where: { id } });
  }
}