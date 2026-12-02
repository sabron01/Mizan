import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Request } from 'express'
import { z } from 'zod'

import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  updateProfileSchema,
} from '@mizan/shared'

import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { Public } from '../../common/decorators/public.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { AuthService } from './auth.service'

const logoutSchema = z.object({ refreshToken: z.string().optional() })

@ApiTags('Authentification')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Connexion et émission des jetons' })
  login(@Body(new ZodPipe(loginSchema)) body: z.infer<typeof loginSchema>, @Req() req: Request) {
    return this.auth.login(body, req.ip, req.headers['user-agent'])
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: "Rotation du jeton d'accès" })
  refresh(@Body(new ZodPipe(refreshSchema)) body: z.infer<typeof refreshSchema>, @Req() req: Request) {
    return this.auth.refresh(body.refreshToken, req.ip, req.headers['user-agent'])
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Déconnexion et révocation du jeton de rafraîchissement' })
  async logout(@Body(new ZodPipe(logoutSchema)) body: z.infer<typeof logoutSchema>, @CurrentUser() user: RequestUser) {
    await this.auth.logout(body.refreshToken, user.id)
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Profil, rôles et permissions effectives' })
  me(@CurrentUser() user: RequestUser) {
    return this.auth.getProfile(user.id)
  }

  @ApiBearerAuth()
  @Patch('me')
  @ApiOperation({ summary: 'Mise à jour du profil et de la langue préférée' })
  updateMe(
    @CurrentUser() user: RequestUser,
    @Body(new ZodPipe(updateProfileSchema)) body: z.infer<typeof updateProfileSchema>,
  ) {
    return this.auth.updateProfile(user.id, body)
  }

  @ApiBearerAuth()
  @Post('change-password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Changement de mot de passe' })
  async changePassword(
    @CurrentUser() user: RequestUser,
    @Body(new ZodPipe(changePasswordSchema)) body: z.infer<typeof changePasswordSchema>,
  ) {
    await this.auth.changePassword(user.id, body)
  }
}
