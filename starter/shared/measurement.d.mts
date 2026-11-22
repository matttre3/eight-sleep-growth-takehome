export type EventName = 'session_start' | 'page_view' | 'engagement' | 'session_progress' | 'scroll_depth' | 'email_form_view' | 'pricing_view' | 'cta_click' | 'feature_change' | 'profile_interaction' | 'configuration_change' | 'email_submit' | 'email_error' | 'add_to_cart' | 'email_capture' | 'experiment_eligible' | 'experiment_exposure'
export type Attribution = { source: string; medium: string; channel: string; campaign?: string; content?: string; term?: string; referrer_domain?: string }
export type Envelope = { schema_version: number; event_id: string; event: EventName; anon_id: string; session_id: string; ts: string; path: string; attribution: Attribution; props: Record<string, unknown> }
export const SESSION_TIMEOUT: number
export const ENGAGEMENT_MS: number
export const QUEUE_TTL: number
export const SCROLL_STEPS: number[]
export const PLACEMENTS: string[]
export const EVENT_NAMES: string[]
export const MEANINGFUL_EVENTS: string[]
export const CHANNELS: string[]
export function isUuid(value: unknown): value is string
export function safeToken(value: unknown): string | undefined
export function unknownAttribution(): Attribution
export function parseAttribution(search: string, referrer?: string, origin?: string): Attribution
export function sanitizeAttribution(value: unknown): Attribution
export function sanitizeEvent(value: unknown, options?: {now?: number; allowCapture?: boolean}): {event?: Envelope; error?: string}
