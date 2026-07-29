import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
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

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}