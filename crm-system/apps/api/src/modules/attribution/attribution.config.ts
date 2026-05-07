import type { AttributionTouchEntity } from "./attribution-touch.entity.js";

export const ATTRIBUTION_FOUNDATION_CONFIG = Object.freeze({
  defaultModel: "FIRST_TOUCH",
  attributionWindowDays: 90,
  dedupWindowHours: 24,
  anchorStage: "LEAD",
  touchPriority: [
    "form_fill",
    "demo_request",
    "webinar_attendance",
    "content_download",
    "ad_click",
    "page_view"
  ] as const,
  dedupeDimensions: [
    "leadId",
    "touchType",
    "sourceChannel",
    "sourceCampaign",
    "contentAsset"
  ] as const
});

const touchPriorityIndex = new Map<string, number>(
  ATTRIBUTION_FOUNDATION_CONFIG.touchPriority.map((touchType, index) => [
    touchType,
    ATTRIBUTION_FOUNDATION_CONFIG.touchPriority.length - index
  ])
);

export function getTouchPriority(touchType: string) {
  return touchPriorityIndex.get(touchType) ?? 0;
}

export function buildTouchDedupKey(touch: AttributionTouchEntity) {
  return ATTRIBUTION_FOUNDATION_CONFIG.dedupeDimensions
    .map((dimension) => String(touch[dimension] ?? ""))
    .join("|");
}
