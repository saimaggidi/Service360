import { apiClient, unwrapApiData } from "@/services/api/api-client";

export interface GeofenceLocationDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  address: string | null;
  isEverywhere: boolean;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  isActive: boolean;
  assignedStaffCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface UpsertGeofencePayload {
  code?: string;
  name: string;
  description?: string | null;
  address?: string | null;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isActive?: boolean;
}

export function buildGoogleMapsUrl(
  lat: number | null | undefined,
  lng: number | null | undefined,
): string | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function parseCoordsFromText(input: string): { latitude: number; longitude: number } | null {
  const text = input.trim();
  if (!text) return null;
  // Matches Google Maps @lat,lng or ?q=lat,lng or plain "lat, lng"
  const patterns = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|destination)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return { latitude: lat, longitude: lng };
    }
  }
  return null;
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(6_371_000 * c * 100) / 100;
}

export function formatDistanceLabel(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || !Number.isFinite(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

class GeofencesService {
  async list(search?: string): Promise<GeofenceLocationDto[]> {
    const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    const res = await apiClient.get<{ success?: boolean; data: GeofenceLocationDto[] } | GeofenceLocationDto[]>(
      `/api/geofences${qs}`,
    );
    return unwrapApiData<GeofenceLocationDto[]>(res);
  }

  async listOptions(): Promise<GeofenceLocationDto[]> {
    const res = await apiClient.get<{ success?: boolean; data: GeofenceLocationDto[] } | GeofenceLocationDto[]>(
      "/api/geofences/options",
    );
    return unwrapApiData<GeofenceLocationDto[]>(res);
  }

  async create(payload: UpsertGeofencePayload): Promise<GeofenceLocationDto> {
    const res = await apiClient.post<{ success?: boolean; data: GeofenceLocationDto } | GeofenceLocationDto>(
      "/api/geofences",
      payload,
    );
    return unwrapApiData<GeofenceLocationDto>(res);
  }

  async update(id: string, payload: Partial<UpsertGeofencePayload>): Promise<GeofenceLocationDto> {
    const res = await apiClient.put<{ success?: boolean; data: GeofenceLocationDto } | GeofenceLocationDto>(
      `/api/geofences/${encodeURIComponent(id)}`,
      payload,
    );
    return unwrapApiData<GeofenceLocationDto>(res);
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const res = await apiClient.delete<{ success?: boolean; data: { deleted: boolean } } | { deleted: boolean }>(
      `/api/geofences/${encodeURIComponent(id)}`,
    );
    return unwrapApiData<{ deleted: boolean }>(res);
  }
}

export const geofencesService = new GeofencesService();
