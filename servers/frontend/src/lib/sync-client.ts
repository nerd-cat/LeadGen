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
    this.emit(type, data);
    this.emit('data_changed', { type, data });

    if (type === 'summary_update') {
        this.emit('all_summaries', data.summaries);
    }

    if (type === 'data_changed') {
        const innerType = data?.type;
        const innerData = data?.data || {};

        if (innerType === 'attendance_db_changed') {
            try {
                const summaries = await api.getAllStudentsSummaries();
                this.emit('all_summaries', summaries);
            } catch (e) {}
        }

        if (innerType === 'attendance_updated') {
            const affectedIds: number[] = innerData?.affectedIds || [];
            for (const id of affectedIds) {
                try {
                    const summary = await api.getStudentSummary(id);
                    this.emit('student_summary', { studentId: id, summary });
                } catch (e) {}
            }
        }

        if (innerType === 'student_added' || innerType === 'student_removed' || innerType === 'student_updated') {
            const sid = innerData?.studentId;
            if (sid) {
                try {
                    const summary = await api.getStudentSummary(sid);
                    this.emit('student_summary', { studentId: sid, summary });
                } catch (e) {}
            }
        }
    }
  }
}

export const syncClient = new SyncClient();
// Auto-start only in browser to avoid SSR side-effects
if (typeof window !== 'undefined') {
  try { syncClient.start(); } catch (e) { console.debug('sync-client auto-start failed', e); }
}

export default syncClient;
