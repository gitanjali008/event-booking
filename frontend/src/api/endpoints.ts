import { apiRequest } from './client';
import { Booking, EventItem, User } from './types';

export interface AuthResponse {
  token: string;
  user: User;
}

/** Fields an admin fills in to create or edit an event. */
export type EventFormData = Omit<EventItem, 'id'>;

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export const authApi = {
  register: (name: string, email: string, password: string) =>
    apiRequest<AuthResponse>('POST', '/api/auth/register', { name, email, password }),
  login: (email: string, password: string) => apiRequest<AuthResponse>('POST', '/api/auth/login', { email, password }),
};

export const eventsApi = {
  listUpcoming: () => apiRequest<EventItem[]>('GET', '/api/events'),
  search: (filters: EventFilters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    return apiRequest<EventItem[]>('GET', `/api/events/search?${params}`);
  },
  get: (id: number) => apiRequest<EventItem>('GET', `/api/events/${id}`),
  create: (data: EventFormData) => apiRequest<EventItem>('POST', '/api/events', data),
  update: (id: number, data: Partial<EventFormData>) => apiRequest<EventItem>('PUT', `/api/events/${id}`, data),
  remove: (id: number) => apiRequest<void>('DELETE', `/api/events/${id}`),
  addSeats: (id: number, seats: number) => apiRequest<EventItem>('POST', `/api/events/${id}/add-seats`, { seats }),
  book: (id: number, tickets: number) => apiRequest<Booking>('POST', `/api/events/${id}/book`, { tickets }),
};

export const bookingsApi = {
  mine: () => apiRequest<Booking[]>('GET', '/api/bookings/me'),
  cancel: (id: number) => apiRequest<Booking>('POST', `/api/bookings/${id}/cancel`),
};
