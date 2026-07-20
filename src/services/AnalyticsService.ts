export type AnalyticsEventName =
  | "session_started"
  | "mode_selected"
  | "zone_visited"
  | "interaction_started"
  | "product_viewed"
  | "product_added"
  | "cart_opened"
  | "cart_updated"
  | "checkout_started"
  | "checkout_completed_mock";

export type AnalyticsPayload = Record<string, string | number | boolean | null>;

type AnalyticsRecord = {
  name: AnalyticsEventName;
  ts: number;
  payload: AnalyticsPayload;
};

const SESSION_KEY = "tcg_analytics_session_v1";

function isDev(): boolean {
  return typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);
}

export class AnalyticsService {
  private sessionId: string;
  private events: AnalyticsRecord[] = [];

  constructor() {
    this.sessionId = this.restoreOrCreateSession();
  }

  private restoreOrCreateSession(): string {
    if (typeof sessionStorage === "undefined") {
      return `s_${Date.now().toString(36)}`;
    }
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { sessionId?: string; events?: AnalyticsRecord[] };
        if (parsed.sessionId) {
          this.events = Array.isArray(parsed.events) ? parsed.events : [];
          return parsed.sessionId;
        }
      }
    } catch {
      // ignore corrupt session
    }
    return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  private persist(): void {
    if (typeof sessionStorage === "undefined") return;
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          sessionId: this.sessionId,
          events: this.events.slice(-100),
        })
      );
    } catch {
      // quota / private mode
    }
  }

  track(name: AnalyticsEventName, payload: AnalyticsPayload = {}): void {
    const record: AnalyticsRecord = {
      name,
      ts: Date.now(),
      payload: { sessionId: this.sessionId, ...payload },
    };
    this.events.push(record);
    this.persist();
    if (isDev()) {
      console.info(`[analytics] ${name}`, record.payload);
    }
  }

  getSessionId(): string {
    return this.sessionId;
  }

  getEvents(): AnalyticsRecord[] {
    return [...this.events];
  }
}

export const analytics = new AnalyticsService();
