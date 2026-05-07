import { Body, Controller, Inject, Param, Post, UsePipes, ValidationPipe } from "@nestjs/common";
import { ResubmitSqlDto, ReviewSqlDto, SubmitSqlDto } from "./dto/review-sql.dto.js";
import { SqlReviewService } from "./sql-review.service.js";

@Controller("sqls")
export class SqlReviewController {
  constructor(@Inject(SqlReviewService) private readonly sqlReviewService: SqlReviewService) {}

  @Post()
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true
    })
  )
  submit(@Body() body: SubmitSqlDto) {
    return this.sqlReviewService.submit(body);
  }

  @Post(":id/review")
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true
    })
  )
  review(@Param("id") id: string, @Body() body: ReviewSqlDto) {
    return this.sqlReviewService.review(id, body);
  }

  @Post(":id/resubmit")
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true
    })
  )
  resubmit(@Param("id") id: string, @Body() body: ResubmitSqlDto) {
    return this.sqlReviewService.resubmit(id, body);
  }

  @Post(":id/opportunity-eligibility")
  opportunityEligibility(@Param("id") id: string) {
    return this.sqlReviewService.getOpportunityEligibility(id);
  }

  @Post(":id/status")
  status(@Param("id") id: string) {
    return this.sqlReviewService.getStatus(id);
  }
}
