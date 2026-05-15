import * as api from './api-client';

type Listener = (event: string, payload?: any) => void;

class SyncClient {
  private listeners: Set<Listener> = new Set();
  private polling = false;
  private lastId = 0;
  private pollController: AbortController | null = null;

  on(listener: Listener) {
    this.listeners.add(listener);
  }

  off(listener: Listener) {
    this.listeners.delete(listener);
  }

  emit(event: string, payload?: any) {
    try { console.debug('sync-client.emit', event, payload); } catch (e) {}
    this.listeners.forEach((l) => {
      try { l(event, payload); } catch (e) { console.error('sync-client listener error', e); }
    });
  }

  start() {
    if (this.polling) return;
    this.polling = true;
    this.startPolling();
  }

  stop() {
    this.polling = false;
    if (this.pollController) {
      try { this.pollController.abort(); } catch (e) {}
      this.pollController = null;
    }
  }

  private async startPolling() {
    while (this.polling) {
      try {
        this.pollController = new AbortController();
        const signal = this.pollController.signal;
        
        const response = await fetch(`/api/events/poll?since=${this.lastId}&timeout=25`, { signal });
        if (!response.ok) {
            await new Promise(r => setTimeout(r, 1000));
            continue;
        }
        
        const body = await response.json();
        if (body && body.success && Array.isArray(body.events)) {
          for (const ev of body.events) {
            try {
              this.lastId = Math.max(this.lastId, ev.id || 0);
              if (ev.type) {
                  this.handleEvent(ev.type, ev.data);
              }
            } catch (e) {
              console.error('sync-client: error handling event', e);
            }
          }
        }
      } catch (e) {
        if ((e as any)?.name === 'AbortError') {
          // normal during stop
        } else {
          console.debug('sync-client.poll error', e);
          await new Promise(r => setTimeout(r, 1000));
        }
      } finally {
        this.pollController = null;
      }
    }
  }

  private async handleEvent(type: string, data: any) {
    // Emit the original event
    this.emit(type, data);
    
    // Emit a generic data_changed event for compatibility with generic listeners,
    // but only if the original event wasn't already data_changed.
    if (type !== 'data_changed') {
        this.emit('data_changed', { type, data });
    }

    // Special handling for summary updates
    if (type === 'summary_update' && data?.summaries) {
        this.emit('all_summaries', data.summaries);
    }

    // Note: Removed redundant fetches for 'attendance_db_changed', 'attendance_updated', etc.
    // because the server now sends explicit 'summary_update' events with the data
    // or the page listener handles the refresh via 'data_changed'.
  }
}

export const syncClient = new SyncClient();
// Auto-start only in browser to avoid SSR side-effects
if (typeof window !== 'undefined') {
  try { syncClient.start(); } catch (e) { console.debug('sync-client auto-start failed', e); }
}

export default syncClient;
