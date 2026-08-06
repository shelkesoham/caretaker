import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Account } from './entities/account.entity';
import { AuditLog } from './entities/audit-log.entity';
import { Seeker } from './entities/seeker.entity';
import { CareRecipient } from './entities/care-recipient.entity';
import { B2bAccount } from './entities/b2b-account.entity';
import { CareNeed } from './entities/care-need.entity';
import {REDIS_CLIENT , redisProvider } from './redis.provider';
import { AuditLogInterceptor } from './interceptors/audit-log.interceptor';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, AuditLog, Seeker, CareRecipient, B2bAccount, CareNeed]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    redisProvider,
    { provide: APP_INTERCEPTOR, useClass: AuditLogInterceptor },
  ],
  exports: [JwtModule, TypeOrmModule, REDIS_CLIENT],
})
export class AuthModule {}