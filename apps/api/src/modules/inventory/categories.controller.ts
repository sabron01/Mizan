import { Controller, Get } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { InventoryService } from './inventory.service'

@ApiTags('Catégories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  @RequirePermissions('categories.read')
  list() {
    return this.inventory.categories()
  }
}
