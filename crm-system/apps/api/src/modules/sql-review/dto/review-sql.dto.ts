import { IsDefined, IsIn, IsOptional, IsString } from "class-validator";

export class SubmitSqlDto {
  @IsDefined()
  @IsString()
  needScenario!: string;

  @IsDefined()
  @IsString()
  keyRoles!: string;

  @IsDefined()
  @IsString()
  timeWindow!: string;

  @IsDefined()
  @IsString()
  constraints!: string;

  @IsDefined()
  @IsString()
  latestInteractionSummary!: string;

  @IsOptional()
  @IsString()
  sourceLeadId?: string;
}

export class ReviewSqlDto {
  @IsIn(["APPROVED", "REJECTED"])
  status!: "APPROVED" | "REJECTED";

  @IsDefined()
  @IsString()
  reviewerId!: string;

  @IsDefined()
  @IsString()
  reviewerRole!: string;

  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class ResubmitSqlDto extends SubmitSqlDto {}
