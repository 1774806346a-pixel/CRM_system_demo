import { Type } from "class-transformer";
import { IsArray, IsIn, IsOptional, IsString, ValidateNested } from "class-validator";

export class MigrationCsvFilesDto {
  @IsOptional()
  @IsString()
  accountsCsv?: string;

  @IsOptional()
  @IsString()
  contactsCsv?: string;

  @IsOptional()
  @IsString()
  leadsCsv?: string;

  @IsOptional()
  @IsString()
  opportunitiesCsv?: string;
}

export class RunMigrationDto {
  @IsIn(["dry-run", "commit", "rollback"])
  mode!: "dry-run" | "commit" | "rollback";

  @IsOptional()
  @IsString()
  targetRunId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ownerDirectory?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => MigrationCsvFilesDto)
  files?: MigrationCsvFilesDto;
}
