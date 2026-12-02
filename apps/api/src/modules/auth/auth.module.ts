import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { AuditModule } from '../audit/audit.module'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'

@Module({
  // `global: true` : le guard JWT global (AppModule) doit pouvoir injecter JwtService.
  imports: [JwtModule.register({ global: true }), AuditModule],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
