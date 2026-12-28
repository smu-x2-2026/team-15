export type Airport = {
  code: string;
  icao: string | null;
  name: string;
  scheduledLocal: string | null;
  scheduledUtc?: string | null;
  revisedLocal?: string | null;
  revisedUtc?: string | null;
  location: { lat: number; lon: number } | null;
};

export type Flight = {
  number: string;
  departureDate: string;
  airline: string | null;
  codeshare: boolean | null;
  status: string | null;
  departure: Airport;
  arrival: Airport;
  checkedAt: string;
};

export type FlightResponse = { flight: Flight } | { error: string };
