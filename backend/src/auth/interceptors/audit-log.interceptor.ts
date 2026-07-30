import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AUDITED_KEY } from '../decorators/audited.decorator';
import { AuditLog } from '../entities/audit-log.entity';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    @InjectRepository(AuditLog) private auditLogRepo: Repository<AuditLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const resourceType = this.reflector.get<string>(AUDITED_KEY, context.getHandler());

    if (!resourceType) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user; // set by JwtAuthGuard
    const resourceId = request.params?.id ?? null;

    return next.handle().pipe(
      tap(() => {
        if (!user) return; // shouldn't happen on an audited route, but guard anyway
        this.auditLogRepo
          .save({
            actor_account: { id: user.sub } as any,
            action: request.method === 'GET' ? 'read' : 'write',
            resource_type: resourceType,
            resource_id: resourceId ?? user.sub, // fallback if no :id param on the route
          })
          .catch((err) => {
            // Never let audit logging failure break the actual request
            console.error('Failed to write audit log:', err.message);
          });
      }),
    );
  }
}