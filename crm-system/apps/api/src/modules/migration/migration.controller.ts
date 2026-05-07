import { Body, Controller, Inject, Post, UsePipes, ValidationPipe } from "@nestjs/common";
import { RunMigrationDto } from "./dto/run-migration.dto.js";
import { MigrationService } from "./migration.service.js";

@Controller("migration/imports")
export class MigrationController {
  constructor(@Inject(MigrationService) private readonly migrationService: MigrationService) {}

  @Post()
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true
    })
  )
  run(@Body() body: RunMigrationDto) {
    return this.migrationService.run(body);
  }
}
