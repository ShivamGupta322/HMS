import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Small in-process TTL cache for the summary endpoint. Keys always start with
 * the hospitalId, so one hospital can never be served another's cached data.
 * For several API instances this would move to Redis with the same keys.
 */
@Injectable()
export class SummaryCache<T = unknown> {
  private readonly store = new Map<string, { value: T; expiresAt: number }>();
  private readonly ttlMs: number;
  private readonly maxEntries = 500;

  constructor(config: ConfigService) {
    this.ttlMs = Number(config.get('SUMMARY_CACHE_TTL_SECONDS', 60)) * 1000;
  }

  key(hospitalId: string, from: string, to: string): string {
    return `${hospitalId}:${from}:${to}`;
  }

  get(key: string): T | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: T): void {
    if (this.ttlMs <= 0) return;
    if (this.store.size >= this.maxEntries) {
      // Drop the oldest entry (Map keeps insertion order).
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}
