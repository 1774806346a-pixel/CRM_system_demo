import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { HealthController } from "./health/health.controller.js";
import { AccountMatchController } from "./modules/account-match/account-match.controller.js";
import { AccountMatchService } from "./modules/account-match/account-match.service.js";
import { Account360Controller } from "./modules/account/account-360.controller.js";
import { Account360Service } from "./modules/account/account-360.service.js";
import { AiModule } from "./modules/ai/ai.module.js";
import { AttributionController } from "./modules/attribution/attribution.controller.js";
import { AttributionQuery } from "./modules/attribution/attribution.query.js";
import { AttributionService } from "./modules/attribution/attribution.service.js";
import { RoutingController } from "./modules/routing/routing.controller.js";
import { RoutingService } from "./modules/routing/routing.service.js";
import { RuleEvaluator } from "./modules/routing/rule-evaluator.js";
import { ContactGraphController } from "./modules/contact-graph/contact-graph.controller.js";
import { ContactGraphService } from "./modules/contact-graph/contact-graph.service.js";
import { DomainStrategy } from "./modules/account-match/match-strategies/domain-strategy.js";
import { NameFuzzyStrategy } from "./modules/account-match/match-strategies/name-fuzzy-strategy.js";
import { InfluenceScoring } from "./modules/contact-graph/influence-scoring.js";
import { FirstTouchAttributionStrategy } from "./modules/attribution/first-touch-attribution.strategy.js";
import { MultiTouchAttributionStrategy } from "./modules/attribution/multi-touch-attribution.strategy.js";
import { AiCostMetricsService } from "./modules/insights/ai-cost-metrics.service.js";
import { FunnelSnapshotService } from "./modules/insights/funnel-snapshot.service.js";
import { InsightsController } from "./modules/insights/insights.controller.js";
import { InsightsQuery } from "./modules/insights/insights.query.js";
import { RoiMetricsService } from "./modules/insights/roi-metrics.service.js";
import { LeadController } from "./modules/lead/lead.controller.js";
import { LeadIntakeWorkflowService } from "./modules/lead/lead-intake-workflow.service.js";
import { LeadService } from "./modules/lead/lead.service.js";
import { CsvMapperService } from "./modules/migration/csv-mapper.service.js";
import { ImportAccountsJob } from "./modules/migration/import-jobs/import-accounts.job.js";
import { ImportLeadsJob } from "./modules/migration/import-jobs/import-leads.job.js";
import { MigrationController } from "./modules/migration/migration.controller.js";
import { MigrationService } from "./modules/migration/migration.service.js";
import { OpportunityController } from "./modules/opportunity/opportunity.controller.js";
import { OpportunityService } from "./modules/opportunity/opportunity.service.js";
import { OpportunityStageMachine } from "./modules/opportunity/stage-machine.js";
import { DiffTrackerService } from "./modules/outreach/diff-tracker.service.js";
import { NurtureController } from "./modules/outreach/nurture.controller.js";
import { NurtureOrchestratorService } from "./modules/outreach/nurture-orchestrator.service.js";
import { OutreachController } from "./modules/outreach/outreach.controller.js";
import { SqlReviewController } from "./modules/sql-review/sql-review.controller.js";
import { SqlReviewService } from "./modules/sql-review/sql-review.service.js";
import { AuthController } from "./modules/auth/auth.controller.js";
import { AuthService } from "./modules/auth/auth.service.js";
import { AuthTokenService } from "./modules/auth/auth-token.service.js";
import { AuthGuard } from "./modules/auth/auth.guard.js";
import { AuditController } from "./modules/audit/audit.controller.js";
import { AuditInterceptor } from "./modules/audit/audit.interceptor.js";
import { AuditService } from "./modules/audit/audit.service.js";
import { EmailConnectorService } from "./modules/integrations/email/email.connector.js";
import { ConflictResolverService } from "./modules/integrations/conflicts/conflict-resolver.service.js";
import { FieldMappingService } from "./modules/integrations/field-mapping/field-mapping.service.js";
import { HubspotConnectorService } from "./modules/integrations/hubspot/hubspot.connector.js";
import { SalesforceConnectorService } from "./modules/integrations/salesforce/salesforce.connector.js";
import { IntegrationsController } from "./modules/integrations/webhook/integrations.controller.js";
import { IntegrationsRegistryService } from "./modules/integrations/webhook/integrations-registry.service.js";
import { WebhookConnectorService } from "./modules/integrations/webhook/webhook.connector.js";
import { DataScopeGuard } from "./modules/iam/data-scope.guard.js";
import { IamAuthGuard } from "./modules/iam/iam-auth.guard.js";
import { IamService } from "./modules/iam/iam.service.js";
import { PermissionGuard } from "./modules/iam/permission.guard.js";
import { ResourceAccessService } from "./modules/iam/resource-access.service.js";
import { QueueModule } from "./modules/queues/queue.module.js";
import { LeadEnrichmentJob } from "./modules/queues/jobs/lead-enrichment.job.js";
import { RoutingJob } from "./modules/queues/jobs/routing.job.js";
import { ObservabilityModule } from "./modules/observability/observability.module.js";
import { TenantContextMiddleware } from "./modules/tenant/tenant-context.middleware.js";
import { TenantContextStore } from "./modules/tenant/tenant-context.store.js";
import { TenantGuard } from "./modules/tenant/tenant.guard.js";
import { TenantQueryService } from "./modules/tenant/tenant-query.service.js";
import { PrismaService } from "./modules/database/prisma.service.js";

@Module({
  imports: [AiModule, QueueModule, ObservabilityModule],
  controllers: [
    HealthController,
    LeadController,
    AttributionController,
    AccountMatchController,
    Account360Controller,
    ContactGraphController,
    RoutingController,
    SqlReviewController,
    MigrationController,
    OpportunityController,
    OutreachController,
    NurtureController,
    AuthController,
    AuditController,
    InsightsController,
    IntegrationsController
  ],
  providers: [
    LeadService,
    LeadIntakeWorkflowService,
    CsvMapperService,
    ImportAccountsJob,
    ImportLeadsJob,
    AttributionQuery,
    FirstTouchAttributionStrategy,
    MultiTouchAttributionStrategy,
    AttributionService,
    AccountMatchService,
    DomainStrategy,
    NameFuzzyStrategy,
    Account360Service,
    ContactGraphService,
    InfluenceScoring,
    RoutingService,
    RuleEvaluator,
    SqlReviewService,
    MigrationService,
    OpportunityService,
    OpportunityStageMachine,
    NurtureOrchestratorService,
    DiffTrackerService,
    AuthService,
    AuthTokenService,
    AuthGuard,
    IamService,
    IamAuthGuard,
    PermissionGuard,
    DataScopeGuard,
    ResourceAccessService,
    AuditService,
    InsightsQuery,
    FunnelSnapshotService,
    RoiMetricsService,
    AiCostMetricsService,
    HubspotConnectorService,
    SalesforceConnectorService,
    EmailConnectorService,
    WebhookConnectorService,
    IntegrationsRegistryService,
    ConflictResolverService,
    FieldMappingService,
    TenantContextStore,
    TenantContextMiddleware,
    TenantGuard,
    TenantQueryService,
    PrismaService,
    LeadEnrichmentJob,
    RoutingJob,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor
    }
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TenantContextMiddleware).forRoutes("*");
  }
}
