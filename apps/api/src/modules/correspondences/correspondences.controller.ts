import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { CorrespondencesService } from './correspondences.service'
import {
  correspondenceTemplateSchema,
  updateCorrespondenceTemplateSchema,
  listCorrespondenceTemplatesSchema,
  correspondenceSchema,
  updateCorrespondenceSchema,
  listCorrespondenceSchema,
} from './correspondences.schemas'

@ApiTags('Correspondances')
@ApiBearerAuth()
@Controller('correspondences')
export class CorrespondencesController {
  constructor(private readonly correspondences: CorrespondencesService) {}

  // ---------- Templates ----------

  @Get('templates')
  @RequirePermissions('correspondences.read')
  listTemplates(
    @Query(new ZodPipe(listCorrespondenceTemplatesSchema)) query: z.infer<typeof listCorrespondenceTemplatesSchema>,
  ) {
    return this.correspondences.listTemplates(query)
  }

  @Get('templates/:id')
  @RequirePermissions('correspondences.read')
  getTemplate(@Param('id') id: string) {
    return this.correspondences.getTemplate(id)
  }

  @Post('templates')
  @RequirePermissions('correspondences.create')
  createTemplate(
    @Body(new ZodPipe(correspondenceTemplateSchema)) body: z.infer<typeof correspondenceTemplateSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.correspondences.createTemplate(body, actor.id)
  }

  @Patch('templates/:id')
  @RequirePermissions('correspondences.update')
  updateTemplate(
    @Param('id') id: string,
    @Body(new ZodPipe(updateCorrespondenceTemplateSchema)) body: z.infer<typeof updateCorrespondenceTemplateSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.correspondences.updateTemplate(id, body, actor.id)
  }

  @Delete('templates/:id')
  @RequirePermissions('correspondences.delete')
  deleteTemplate(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.correspondences.deleteTemplate(id, actor.id)
  }

  // ---------- Correspondence letters ----------

  @Get()
  @RequirePermissions('correspondences.read')
  list(@Query(new ZodPipe(listCorrespondenceSchema)) query: z.infer<typeof listCorrespondenceSchema>) {
    return this.correspondences.list(query)
  }

  @Get(':id')
  @RequirePermissions('correspondences.read')
  get(@Param('id') id: string) {
    return this.correspondences.get(id)
  }

  @Post()
  @RequirePermissions('correspondences.create')
  create(
    @Body(new ZodPipe(correspondenceSchema)) body: z.infer<typeof correspondenceSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.correspondences.create(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('correspondences.update')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updateCorrespondenceSchema)) body: z.infer<typeof updateCorrespondenceSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.correspondences.update(id, body, actor.id)
  }

  @Post(':id/send')
  @RequirePermissions('correspondences.validate')
  send(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.correspondences.send(id, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('correspondences.delete')
  delete(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.correspondences.delete(id, actor.id)
  }
}
