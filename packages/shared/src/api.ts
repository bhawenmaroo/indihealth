export type ApiUser = { id: string; name: string; email: string; phone?: string | null; role: 'PATIENT' | 'DOCTOR' | 'LAB' | 'ADMIN' };
export type ApiProvider = { id: string; displayName: string; specialty: string; careType: 'HUMAN' | 'VETERINARY' | 'DIAGNOSTICS'; location?: string | null; fee: number; user?: { id: string; name: string } };
export type ApiDiagnosticTest = { id: string; code: string; name: string; description?: string | null; pricePaise: number; turnaround: string; category: string };
export type ApiAppointment = { id: string; reference: string; patientId: string; providerProfileId?: string | null; careType: 'HUMAN' | 'VETERINARY' | 'DIAGNOSTICS'; serviceName: string; dateTime: string; mode: 'VIDEO' | 'CLINIC' | 'HOME_COLLECTION' | 'LAB_VISIT'; status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'; amountPaise: number; notes?: string | null };
export type ApiPet = { id: string; name: string; species: string; breed?: string | null; ageLabel?: string | null };
export type AuthResponse = { user: ApiUser; token: string };

let baseUrl = 'http://localhost:4000';
export function configureApiBaseUrl(url: string) {
  const normalized = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(normalized)) throw new Error('API URL must start with http:// or https://');
  baseUrl = normalized;
}
export function getApiBaseUrl() { return baseUrl; }

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message); this.name = 'ApiError'; this.status = status; this.details = details;
  }
}

async function request<T>(path: string, options: { method?: string; token?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { method: options.method || 'GET', headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) });
  } catch {
    throw new ApiError('Cannot reach IndiHealth 360. Check the API URL and network connection.', 0);
  }
  const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) throw new ApiError(typeof payload.error === 'string' ? payload.error : 'The request could not be completed.', response.status, payload.details);
  return payload as T;
}

export const api = {
  health: () => request<{ status: string; service: string; version: string }>('/api/health'),
  register: (input: { name: string; email: string; password: string; phone?: string }) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) => request<AuthResponse>('/api/auth/login', { method: 'POST', body: input }),
  me: (token: string) => request<{ user: ApiUser }>('/api/auth/me', { token }),
  patientProfile: (token: string) => request<{ profile: ApiUser & { createdAt: string } }>('/api/patient/profile', { token }),
  updatePatientProfile: (token: string, input: { name?: string; email?: string; phone?: string | null }) => request<{ profile: ApiUser & { createdAt: string } }>('/api/patient/profile', { method: 'PATCH', token, body: input }),
  providers: (careType?: ApiProvider['careType']) => request<{ providers: ApiProvider[] }>(`/api/providers${careType ? `?careType=${encodeURIComponent(careType)}` : ''}`),
  diagnosticTests: () => request<{ tests: ApiDiagnosticTest[] }>('/api/diagnostic-tests'),
  appointments: (token: string) => request<{ appointments: ApiAppointment[] }>('/api/appointments', { token }),
  createAppointment: (token: string, input: { providerProfileId?: string; careType: ApiAppointment['careType']; serviceName: string; dateTime: string; mode: ApiAppointment['mode']; amountPaise?: number; notes?: string; petId?: string }) => request<{ appointment: ApiAppointment }>('/api/appointments', { method: 'POST', token, body: input }),
  updateAppointmentStatus: (token: string, id: string, status: ApiAppointment['status']) => request<{ appointment: ApiAppointment }>(`/api/appointments/${encodeURIComponent(id)}/status`, { method: 'PATCH', token, body: { status } }),
  pets: (token: string) => request<{ pets: ApiPet[] }>('/api/pets', { token }),
  createPet: (token: string, input: { name: string; species: string; breed?: string; ageLabel?: string }) => request<{ pet: ApiPet }>('/api/pets', { method: 'POST', token, body: input }),
};
