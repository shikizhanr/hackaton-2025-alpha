import type { Offer, OffersResponse, ClientInfo } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;


// ---------- типы под ответ FastAPI ----------

interface BackendOffer {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  description: string;
  highlight?: string;
  rate?: number;
  termMonths?: number;
  amountFrom?: number;
  amountTo?: number;
}

interface BackendClientInfo {
  age: number;
  region: string;
  official_salary?: number | null;
}

interface BackendResponse {
  client_id: number;
  predicted_income: number;
  offer: BackendOffer[];
  client_info: BackendClientInfo;
}

// маппер JSON -> типы фронта
function mapBackendToOffersResponse(payload: BackendResponse): OffersResponse {
  const clientInfo: ClientInfo = {
    age: payload.client_info.age,
    region: payload.client_info.region,
    officialSalary:
      payload.client_info.official_salary !== undefined
        ? payload.client_info.official_salary
        : null,
  };

  const offers: Offer[] = payload.offer.map((o) => ({
    id: o.id,
    kind: o.kind,
    title: o.title,
    subtitle: o.subtitle,
    description: o.description,
    highlight: o.highlight,
    rate: o.rate,
    termMonths: o.termMonths,
    amountFrom: o.amountFrom,
    amountTo: o.amountTo,
  }));

  return {
    clientId: String(payload.client_id),
    offers,
    predictedIncome: payload.predicted_income,
    clientInfo,
  };
}

export async function fetchOffers(clientId: string): Promise<OffersResponse> {
  if (!clientId.trim()) {
    throw new Error('ID клиента не может быть пустым');
  }
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not defined');
  }
  const base = API_BASE_URL.replace(/\/$/, '');
  const url = `${base}/api/predict/${encodeURIComponent(clientId)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    let detail = '';
    try {
      const errorBody = await res.json();
      detail =
        typeof (errorBody as any).detail === 'string'
          ? (errorBody as any).detail
          : JSON.stringify((errorBody as any).detail);
    } catch {
      // ignore
    }
    throw new Error(
      detail || `Ошибка сервера: ${res.status} ${res.statusText}`,
    );
  }

  const data = (await res.json()) as BackendResponse;
  return mapBackendToOffersResponse(data);
}
