import { Controller, Get } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { QualityService } from './quality.service'

@ApiTags('Qualité des données')
@ApiBearerAuth()
@Controller('quality')
export class QualityController {
  constructor(private readonly quality: QualityService) {}

  @Get('anomalies')
  @RequirePermissions('settings.read')
  getAnomalies() {
    return this.quality.getAnomalies()
  }
}
