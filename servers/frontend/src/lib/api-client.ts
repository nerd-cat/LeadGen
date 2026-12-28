/**
 * API client for FastAPI backend.
 * Provides a unified REST-based interface for frontend communication.
 */

async function getBackendUrl(): Promise<string> {
  return '';
}

async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const backendUrl = await getBackendUrl();
  const method = (options.method || 'GET').toUpperCase();
  const baseHeaders: Record<string, string> = {};

  const authSession = sessionStorage.getItem('leadgen:auth');
  let token: string | undefined;
  if (authSession) {
      try {
          const parsed = JSON.parse(authSession);
          token = parsed.token;
      } catch (e) {}
  }
  if (token) {
      baseHeaders['Authorization'] = `Bearer ${token}`;
  }

  if (method !== 'GET' || options.body) {
    baseHeaders['Content-Type'] = 'application/json';
  }
  const response = await fetch(`${backendUrl}${endpoint}`, {
    ...options,
    headers: { ...baseHeaders, ...(options.headers as Record<string, string>) },
  });

  if (!response.ok) {
    let errorData: any = { error: `HTTP ${response.status}` };
    try {
      errorData = await response.json();
    } catch {}
    throw new Error(errorData.error || errorData.message || errorData.detail || `HTTP ${response.status}`);
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return response.json();
  }
  return response;
}

// --- Student Operations ---

export async function getFilteredStudents(filters: { date?: string; searchQuery?: string | null; statusFilter?: string | null; gradeFilter?: string | null; classFilter?: string | null; roleFilter?: string | null }) {
  const params = new URLSearchParams();
  if (filters?.date) params.set('date', filters.date);
  if (filters?.searchQuery) params.set('searchQuery', String(filters.searchQuery));
  if (filters?.statusFilter) params.set('statusFilter', String(filters.statusFilter));
  if (filters?.gradeFilter) params.set('gradeFilter', String(filters.gradeFilter));
  if (filters?.classFilter) params.set('classFilter', String(filters.classFilter));
  if (filters?.roleFilter) params.set('roleFilter', String(filters.roleFilter));
  const result = await fetchAPI(`/api/students?${params.toString()}`);
  return result.students || [];
}

export async function getStudentById(studentId: string) {
  const result = await fetchAPI(`/api/students/${studentId}`);
  return result.student || null;
}

export async function saveAttendance(students: any[]) {
  return await fetchAPI('/api/save-attendance', { method: 'POST', body: JSON.stringify({ students }) });
}

export async function addStudent(studentData: any) {
  return await fetchAPI('/api/add-student', { method: 'POST', body: JSON.stringify(studentData) });
}

export async function removeStudent(studentId: string) {
  return await fetchAPI('/api/remove-student', { method: 'POST', body: JSON.stringify({ studentId }) });
}

export async function updateStudent(studentId: string, data: any) {
  return await fetchAPI('/api/update-student', { method: 'POST', body: JSON.stringify({ studentId, data }) });
}

// --- Attendance/Reporting ---

export async function getStudentMonthlyAttendance(studentId: string, month?: string) {
  const query = month ? `?month=${month}` : '';
  const result = await fetchAPI(`/api/students/${studentId}/attendance${query}`);
  return { attendanceHistory: result.attendanceHistory || [], schoolDays: result.schoolDays || [] };
}

export async function getStudentAttendanceTrend(studentId: string, month: string) {
  const result = await fetchAPI(`/api/students/${studentId}/attendance/trend?month=${month}`);
  return result.points || [];
}

function toQueryString(opts: Record<string, unknown>): string {
  const params = new URLSearchParams();
  Object.entries(opts || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      params.set(key, String(value));
    }
  });
  return params.toString();
}

export async function getAttendanceAggregate(opts: any) {
  return await fetchAPI(`/api/attendance/aggregate?${toQueryString(opts)}`);
}

export async function getAttendanceTrend(opts: any) {
  return await fetchAPI(`/api/attendance/trend?${toQueryString(opts)}`);
}

export async function getAttendanceHasData(opts: any) {
  const result = await fetchAPI(`/api/attendance/has_data?${toQueryString(opts)}`);
  return !!result.hasData;
}

export async function getAllStudentsSummaries() {
  const result = await fetchAPI('/api/students');
  return (result.students || []).map((s: any) => ({ studentId: s.student_id, name: s.name, grade: s.grade, className: s.className, summary: s.summary || {} }));
}

export async function getStudentSummary(studentId: string) {
  return await fetchAPI(`/api/students/${studentId}/summary`);
}

// --- Auth/Scanner/Logs ---

export async function scanStudent(fingerprint: string, scannerToken?: string) {
  return await fetchAPI('/api/scan', { method: 'POST', body: JSON.stringify({ fingerprint, scannerToken }) });
}

export async function authenticate(role: string, password: string) {
  return await fetchAPI('/api/auth/login', { method: 'POST', body: JSON.stringify({ role, password }) });
}

export async function validatePassword(role: string, password: string) {
  const res = await fetchAPI('/api/auth/validate', { method: 'POST', body: JSON.stringify({ role, password }) });
  return !!res.valid;
}

export async function validateAuthToken(token: string) {
  const res = await fetchAPI('/api/auth/validate', { method: 'POST', body: JSON.stringify({ token }) });
  return !!res.valid;
}

export async function updatePasswords(passwords: Record<string, string>, authorizerRole: string, authorizerPassword: string) {
  return await fetchAPI('/api/update-passwords', { method: 'POST', body: JSON.stringify({ passwords, authorizerRole, authorizerPassword }) });
}

export async function getActionLogs() {
  const res = await fetchAPI('/api/action-logs');
  return res.logs || [];
}

export async function appendToActionLog(timestamp: string, action: string) {
  return await fetchAPI('/api/append-action-log', { method: 'POST', body: JSON.stringify({ timestamp, action }) });
}

export async function clearActionLogs(role: string) {
  return await fetchAPI('/api/clear-action-logs', { method: 'POST', body: JSON.stringify({ role }) });
}

export async function getAuthLogs() {
  const res = await fetchAPI('/api/auth-logs');
  return res.logs || [];
}

export async function appendToAuthLog(timestamp: string, message: string) {
  return await fetchAPI('/api/append-auth-log', { method: 'POST', body: JSON.stringify({ timestamp, message }) });
}

export async function clearAuthLogs(role: string) {
  return await fetchAPI('/api/clear-auth-logs', { method: 'POST', body: JSON.stringify({ role }) });
}

// --- Backup/Export ---

export async function listBackups() {
  const res = await fetchAPI('/api/list-backups');
  return { students: res.students || [], attendance: res.attendance || [] };
}

export async function restoreBackup(dataType: string, filename: string) {
  return await fetchAPI('/api/restore-backup', { method: 'POST', body: JSON.stringify({ dataType, filename }) });
}

export async function createBackup(dataType: string, timestamp: string, isFrozen: boolean) {
  const res = await fetchAPI('/api/create-backup', { method: 'POST', body: JSON.stringify({ dataType, timestamp, isFrozen }) });
  return res.filename;
}

export async function downloadBackup(dataType: string, filename: string, authorizerRole?: string, authorizerPassword?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authorizerRole && authorizerPassword) {
    headers['X-Authorizer-Role'] = authorizerRole;
    headers['X-Authorizer-Password'] = authorizerPassword;
  }
  const response = await fetch(`/api/download-backup`, { method: 'POST', headers, body: JSON.stringify({ dataType, filename }) });
  if (!response.ok) throw new Error('Download failed');
  return await response.blob();
}

export async function deleteBackup(dataType: string, filename: string) {
  return await fetchAPI('/api/delete-backup', { method: 'POST', body: JSON.stringify({ dataType, filename }) });
}

export async function deleteAllBackups() {
  return await fetchAPI('/api/delete-all-backups', { method: 'POST' });
}

async function fetchDownload(endpoint: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(endpoint, init);
  if (!response.ok) {
    let detail = `Download failed (HTTP ${response.status})`;
    try {
      const data = await response.json();
      detail = data.detail || data.error || data.message || detail;
    } catch {}
    throw new Error(detail);
  }
  return response;
}

export async function downloadStudentDataAsCsv() {
  return await (await fetchDownload('/api/download-student-data-csv')).text();
}

export async function downloadStudentDataAsJson() {
  const res = await fetchAPI('/api/download-student-data-json');
  return JSON.stringify(res, null, 2);
}

export async function uploadStudentDataFromCsv(csvContent: string, timestamp: string, isFrozen: boolean, authorizerRole: string, authorizerPassword: string) {
  return await fetchAPI('/api/upload-student-data-csv', { method: 'POST', body: JSON.stringify({ csvContent, timestamp, isFrozen, authorizerRole, authorizerPassword }) });
}

export async function uploadStudentDataFromJson(jsonContent: string, timestamp: string, isFrozen: boolean, authorizerRole: string, authorizerPassword: string) {
  return await fetchAPI('/api/upload-student-data-json', { method: 'POST', body: JSON.stringify({ jsonContent, timestamp, isFrozen, authorizerRole, authorizerPassword }) });
}

export async function downloadAttendanceHistoryAsJson() {
  const res = await fetchAPI('/api/download-attendance-history-json');
  return JSON.stringify(res, null, 2);
}

export async function downloadDetailedAttendanceHistoryAsCsv() {
  return await (await fetchDownload('/api/download-detailed-attendance-history-csv')).text();
}

export async function downloadAttendanceSummaryAsCsv() {
  return await (await fetchDownload('/api/download-attendance-summary-csv')).text();
}

export async function downloadStudentAttendanceSummaryAsCsv(student: any) {
  return await (await fetchDownload('/api/download-student-attendance-summary-csv', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId: student.student_id }) })).text();
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function downloadStudentDataAsPdf(): Promise<string> {
  return blobToBase64(await (await fetchDownload('/api/download-student-data-pdf')).blob());
}

export async function downloadAttendanceSummaryAsPdf(): Promise<string> {
  return blobToBase64(await (await fetchDownload('/api/download-attendance-summary-pdf')).blob());
}

export async function downloadStudentAttendanceSummaryAsPdf(student: any): Promise<string> {
  return blobToBase64(await (await fetchDownload('/api/download-student-attendance-summary-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId: student.student_id }),
  })).blob());
}

// --- Misc ---

let clockOffsetMs = 0;
let serverTimezone = 'Asia/Colombo';

export function getServerTimezone(): string {
  return serverTimezone;
}

export function serverNow(): Date {
  return new Date(Date.now() + clockOffsetMs);
}

export function getServerTodayKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: serverTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(serverNow());
}

export function getServerToday(): Date {
  const [year, month, day] = getServerTodayKey().split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatServerDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: serverTimezone,
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatServerTimestamp(date: Date = serverNow()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: serverTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const hour = values.hour === '24' ? '00' : values.hour;
  return `${values.year}-${values.month}-${values.day}T${hour}-${values.minute}-${values.second}`;
}

export async function getCurrentTime(): Promise<Date> {
  const startedAt = Date.now();
  const result = await fetchAPI('/api/time');
  if (result?.timezone) serverTimezone = String(result.timezone);
  if (typeof result?.epochMs === 'number') clockOffsetMs = result.epochMs - startedAt;
  return serverNow();
}

export async function getStaticFilters() {
  return await fetchAPI('/api/static-filters');
}

export async function deleteHistory() {
  return await fetchAPI('/api/delete-history', { method: 'POST' });
}

export async function deleteAllStudentData() {
  return await fetchAPI('/api/delete-all-student-data', { method: 'POST' });
}

// --- Backward compatibility export ---
export const apiClient = {
  getFilteredStudents,
  getStudentById,
  saveAttendance,
  addStudent,
  removeStudent,
  updateStudent,
  getStudentMonthlyAttendance,
  getStudentAttendanceTrend,
  getAttendanceAggregate,
  getAttendanceTrend,
  getAttendanceHasData,
  getAllStudentsSummaries,
  getStudentSummary,
  scanStudent,
  authenticate,
  validatePassword,
  validateAuthToken,
  updatePasswords,
  getActionLogs,
  appendToActionLog,
  clearActionLogs,
  getAuthLogs,
  appendToAuthLog,
  clearAuthLogs,
  listBackups,
  restoreBackup,
  createBackup,
  downloadBackup,
  deleteBackup,
  deleteAllBackups,
  downloadStudentDataAsCsv,
  downloadStudentDataAsJson,
  uploadStudentDataFromCsv,
  uploadStudentDataFromJson,
  downloadAttendanceHistoryAsJson,
  downloadDetailedAttendanceHistoryAsCsv,
  downloadAttendanceSummaryAsCsv,
  downloadStudentAttendanceSummaryAsCsv,
  downloadStudentDataAsPdf,
  downloadAttendanceSummaryAsPdf,
  downloadStudentAttendanceSummaryAsPdf,
  getCurrentTime,
  getServerTimezone,
  getServerToday,
  getServerTodayKey,
  formatServerDateTime,
  formatServerTimestamp,
  getStaticFilters,
  deleteHistory,
  deleteAllStudentData,
  // These are no longer supported in the simplified client
  on: (...args: any[]) => {},
  off: (...args: any[]) => {},
  connect: () => {},
  disconnect: () => {},
  isConnected: () => true,
};
