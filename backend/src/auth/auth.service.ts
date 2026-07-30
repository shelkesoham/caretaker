import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import Redis from 'ioredis';
import { Account, AccountRole } from './entities/account.entity';
import { REDIS_CLIENT } from './redis.provider';

const OTP_TTL_SECONDS = 300; // 5 minutes

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Account) private accountsRepo: Repository<Account>,
    @Inject(REDIS_CLIENT) private redis: Redis,
    private jwtService: JwtService,
  ) {}

  private otpKey(phone: string) {
    return `otp:${phone}`;
  }

  async sendOtp(phone: string, role: AccountRole) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await this.redis.set(this.otpKey(phone), JSON.stringify({ code, role }), 'EX', OTP_TTL_SECONDS);
    // TODO: wire a real SMS provider later — logging for dev only
    console.log(`[DEV ONLY] OTP for ${phone}: ${code}`);
    return { message: 'OTP sent' };
  }

  async verifyOtp(phone: string, code: string) {
    const raw = await this.redis.get(this.otpKey(phone));
    if (!raw) {
      throw new BadRequestException('OTP expired or not requested');
    }

    const stored = JSON.parse(raw);
    if (stored.code !== code) {
      throw new BadRequestException('Invalid OTP code');
    }
    await this.redis.del(this.otpKey(phone));

    let account = await this.accountsRepo.findOne({ where: { phone_number: phone } });
    if (!account) {
      account = this.accountsRepo.create({
        phone_number: phone,
        role: stored.role,
        full_name: `User ${phone}`,
      });
      account = await this.accountsRepo.save(account);
    }

    const payload = { sub: account.id, role: account.role };
    const access_token = this.jwtService.sign(payload);
    return { access_token };
  }
}