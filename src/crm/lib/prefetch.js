import { client } from "@/api/client";
import { sessionCache } from "../../shared/cache/sessionCache";

const PREFETCH_STALE_MS = 30000;

function warm(key, fetcher) {
  if (sessionCache.isFresh(key, PREFETCH_STALE_MS)) return;
  Promise.resolve()
    .then(() => sessionCache.fetchAndCache(key, fetcher))
    .catch(() => {});
}

/**
 * Prefetches primary route data on link hover/touch/focus so tab transitions
 * render immediately from sessionCache without showing a loading state.
 */
export function prefetchRouteData(to) {
  switch (to) {
    case "/":
      warm("crm:dashboard:", () => client.entities.Dashboard.get().catch(() => null));
      break;
    case "/members":
      warm("crm:entity:members:list:-created_date:500", () => client.entities.Member.list("-created_date", 500));
      warm("crm:entity:plans:list:-created_date:100", () => client.entities.MembershipPlan.list("-created_date", 100));
      warm("crm:entity:trainers:list:-created_date:100", () => client.entities.Trainer.list("-created_date", 100));
      break;
    case "/finance":
      warm("crm:entity:transactions:list:-date:500", () => client.entities.Transaction.list("-date", 500));
      warm("crm:entity:trainers:list:-created_date:100", () => client.entities.Trainer.list("-created_date", 100));
      break;
    case "/staff":
    case "/trainers":
      warm("crm:entity:trainers:list:-created_date:100", () => client.entities.Trainer.list("-created_date", 100));
      warm("crm:entity:members:list:-created_date:500", () => client.entities.Member.list("-created_date", 500));
      break;
    case "/plans":
      warm("crm:entity:plans:list:-created_date:100", () => client.entities.MembershipPlan.list("-created_date", 100));
      warm("crm:entity:members:list:-created_date:500", () => client.entities.Member.list("-created_date", 500));
      break;
    case "/wallet":
      warm("crm:wallet:summary", () => client.wallet.get());
      warm("crm:wallet:withdrawals", () => client.wallet.withdrawals());
      break;
    default:
      break;
  }
}
