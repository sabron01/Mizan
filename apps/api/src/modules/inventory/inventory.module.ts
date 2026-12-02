import { Module } from '@nestjs/common'
import { AuditModule } from '../audit/audit.module'
import { MetersController } from './meters.controller'
import { PlacesController } from './places.controller'
import { InventoryService } from './inventory.service'
import { CategoriesController } from './categories.controller'

@Module({
  imports: [AuditModule],
  controllers: [PlacesController, MetersController, CategoriesController],
  providers: [InventoryService],
})
export class InventoryModule {}
