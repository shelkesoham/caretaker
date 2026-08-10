import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { DispatchModule } from './dispatch/dispatch.module';
import { SessionsModule } from './sessions/sessions.module';
import { CaretakersModule } from './caretakers/caretakers.module';
import { VerificationModule } from './verification/verification.module';
import { ObserverModule } from './observer/observer.module';
import { RatingsModule } from './ratings/ratings.module';
import { IncidentsModule } from './incidents/incidents.module';
import { BillingModule } from './billing/billing.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { CareSeekerModule } from './care-seeker/care-seeker.module';
import { AdminModule } from './admin/admin.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: false, // never true — we use migrations
        migrations: ['dist/migrations/*.js'],
      }),
    }),
    AuthModule,
    BookingsModule,
    DispatchModule,
    SessionsModule,
    CaretakersModule,
    VerificationModule,
    ObserverModule,
    RatingsModule,
    IncidentsModule,
    BillingModule,
    CareSeekerModule,
    AdminModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
