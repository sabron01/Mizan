import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { ExercisesService } from './exercises.service'
import { createExerciseSchema, listExercisesSchema } from './exercises.schemas'

@ApiTags('Exercices')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get()
  @RequirePermissions('exercises.read')
  list(@Query(new ZodPipe(listExercisesSchema)) query: z.infer<typeof listExercisesSchema>) {
    return this.exercises.list(query)
  }

  @Get(':id')
  @RequirePermissions('exercises.read')
  get(@Param('id') id: string) {
    return this.exercises.get(id)
  }

  @Post()
  @RequirePermissions('exercises.manage')
  create(
    @Body(new ZodPipe(createExerciseSchema)) body: z.infer<typeof createExerciseSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.exercises.create(body, actor.id)
  }

  @Post(':id/close')
  @RequirePermissions('exercises.manage')
  close(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.exercises.close(id, actor.id)
  }

  @Post(':id/reopen')
  @RequirePermissions('exercises.manage')
  reopen(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.exercises.reopen(id, actor.id)
  }
}
