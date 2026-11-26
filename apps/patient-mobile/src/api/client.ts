

import Constants from 'expo-constants';
import { storage } from '../storage/storage';
import {
  AuthResponse,
  TodayViewData,
  CarePlanTask,
  Medication,
  Alert,
  UserProfile,
  FoodVisionRecognitionResult,
  VoiceParseResponse,
  TodayMacroDashboard,
} from '../types';

// Automatically resolve Mac's local network IP from Expo so physical phones connect seamlessly
const getDevHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    return `http://${ip}:4000/api/v1`;
  }
  return 'http://localhost:4000/api/v1';
};

const getDevFoodWorkerHost = () => {
  if (process.env.EXPO_PUBLIC_FOOD_WORKER_URL) {
    return process.env.EXPO_PUBLIC_FOOD_WORKER_URL;
  }
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    return `http://${ip}:8787`;
  }
  return 'http://localhost:8787';
};

const BASE_URL = getDevHost();
const FOOD_WORKER_URL = getDevFoodWorkerHost();

export class ApiError extends Error {
  statusCode: number;
  data: any;

  constructor(message: string, statusCode: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.data = data;
  }
}

class ApiClient {
  private isRefreshing = false;
  private refreshSubscribers: ((token: string) => void)[] = [];

  private async getAuthToken(): Promise<string | null> {
    return storage.getItem('access_token');
  }

  private async getRefreshToken(): Promise<string | null> {
    return storage.getItem('refresh_token');
  }

  private onTokenRefreshed(token: string) {
    this.refreshSubscribers.forEach((cb) => cb(token));
    this.refreshSubscribers = [];
  }

  private addRefreshSubscriber(cb: (token: string) => void) {
    this.refreshSubscribers.push(cb);
  }

  async request<T = any>(
    endpoint: string,
    options: RequestInit = {},
    isRetry = false
  ): Promise<T> {
    const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const token = await this.getAuthToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    let response: Response;
    try {
      response = await fetch(url, config);
    } catch (err: any) {
      throw new ApiError(
        err?.message || 'Network connection failed. Please verify API is running.',
        0
      );
    }

    // Handle 401 Unauthorized — Refresh Token flow
    if (response.status === 401 && !isRetry && !endpoint.includes('/auth/')) {
      if (!this.isRefreshing) {
        this.isRefreshing = true;
        try {
          const refreshToken = await this.getRefreshToken();
          if (!refreshToken) {
            throw new Error('No refresh token');
          }

          const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          });

          if (!refreshRes.ok) {
            throw new Error('Refresh failed');
          }

          const refreshData = await refreshRes.json();
          await storage.setItem('access_token', refreshData.accessToken);
          if (refreshData.refreshToken) {
            await storage.setItem('refresh_token', refreshData.refreshToken);
          }

          this.isRefreshing = false;
          this.onTokenRefreshed(refreshData.accessToken);

          // Retry original request
          return this.request<T>(endpoint, options, true);
        } catch (refreshErr) {
          this.isRefreshing = false;
          await storage.removeItem('access_token');
          await storage.removeItem('refresh_token');
          await storage.removeItem('user_info');
          throw new ApiError('Session expired. Please log in again.', 401);
        }
      } else {
        // Wait for token refresh
        return new Promise<T>((resolve, reject) => {
          this.addRefreshSubscriber((newToken: string) => {
            options.headers = {
              ...options.headers,
              Authorization: `Bearer ${newToken}`,
            };
            this.request<T>(endpoint, options, true).then(resolve).catch(reject);
          });
        });
      }
    }

    // Parse response
    const text = await response.text();
    let data: any = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      const errorMsg =
        (data && typeof data === 'object' && (data.message || data.error)) ||
        `Request failed with status ${response.status}`;
      throw new ApiError(
        Array.isArray(errorMsg) ? errorMsg.join(', ') : String(errorMsg),
        response.status,
        data
      );
    }

    return data as T;
  }

  // HTTP Helpers
  get<T = any>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', headers });
  }

  post<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  }

  put<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  }

  patch<T = any>(endpoint: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
      headers,
    });
  }

  delete<T = any>(endpoint: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', headers });
  }

  // Domain-specific endpoints
  async login(email: string, password: string): Promise<AuthResponse> {
    return await this.post<AuthResponse>('/auth/login', { email, password });
  }

  async loginWithGoogle(data: {
    email: string;
    firstName?: string;
    lastName?: string;
    photoUrl?: string;
    idToken?: string;
    role?: string;
  }): Promise<AuthResponse> {
    return await this.post<AuthResponse>('/auth/google', data);
  }

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: string;
  }): Promise<AuthResponse> {
    return await this.post<AuthResponse>('/auth/register', data);
  }

  async logout(): Promise<void> {
    try {
      await this.post('/auth/logout');
    } catch {
      // ignore
    } finally {
      await storage.removeItem('access_token');
      await storage.removeItem('refresh_token');
      await storage.removeItem('user_info');
    }
  }

  async getMyProfile(): Promise<UserProfile> {
    try {
      const data = await this.get<UserProfile>('/patients/me');
      await storage.setItem('cache_patient_profile', JSON.stringify(data));
      return data;
    } catch (err) {
      const cached = await storage.getItem('cache_patient_profile');
      if (cached) return JSON.parse(cached);
      throw err;
    }
  }

  async updateMyProfile(data: Partial<UserProfile>): Promise<UserProfile> {
    const res = await this.put<UserProfile>('/patients/me', data);
    await storage.setItem('cache_patient_profile', JSON.stringify(res));
    return res;
  }

  async updateOnboardingStage(stage: string): Promise<any> {
    return this.put('/patients/me/onboarding-stage', { stage });
  }

  async checkoutMembership(data: {
    tier: string;
    price: string;
    amountInr: number;
    paymentMethod: string;
    transactionRef?: string;
  }): Promise<any> {
    return this.post('/patients/me/checkout', data);
  }

  async getTodayView(): Promise<TodayViewData> {
    try {
      const data = await this.get<TodayViewData>('/patients/me/today');
      await storage.setItem('cache_today_view', JSON.stringify(data));
      return data;
    } catch (err) {
      const cached = await storage.getItem('cache_today_view');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch { }
      }
      return {
        date: new Date().toISOString().split('T')[0] ?? '',
        activeCarePlan: null,
        medications: [],
        todayMedicationEvents: [],
        vitals: [],
        todayMeals: [],
      };
    }
  }

  async updateTaskStatus(taskId: string, status: 'PENDING' | 'COMPLETED'): Promise<CarePlanTask> {
    return await this.patch<CarePlanTask>(`/care-plans/tasks/${taskId}/status`, { status });
  }

  async getMyMedications(): Promise<Medication[]> {
    try {
      const data = await this.get<Medication[]>('/medications/my');
      await storage.setItem('cache_my_medications', JSON.stringify(data));
      return data;
    } catch (err) {
      const cached = await storage.getItem('cache_my_medications');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch { }
      }
      return [];
    }
  }

  async getMyAdherence(days = 30): Promise<any> {
    try {
      return await this.get(`/medications/my/adherence?days=${days}`);
    } catch {
      return { adherenceRate: 0, totalDoses: 0, takenDoses: 0 };
    }
  }

  async recordAdherence(
    medicationId: string,
    status: 'TAKEN' | 'MISSED' | 'DELAYED',
    scheduledAt: string
  ): Promise<any> {
    return await this.post(`/medications/${medicationId}/adherence`, {
      status,
      scheduledAt,
      occurredAt: new Date().toISOString(),
      source: 'SELF_REPORTED',
    });
  }

  async getMyAlerts(): Promise<Alert[]> {
    try {
      const data = await this.get<Alert[]>('/alerts/my');
      await storage.setItem('cache_my_alerts', JSON.stringify(data));
      return data;
    } catch {
      const cached = await storage.getItem('cache_my_alerts');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch { }
      }
      return [];
    }
  }

  async getPreVisitTemplates(): Promise<any[]> {
    try {
      return await this.get('/visits/templates?formType=PRE_VISIT');
    } catch {
      return [];
    }
  }

  // Nutrition & Meals
  async logMeal(data: {
    mealType: string;
    name: string;
    calories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams?: number;
  }): Promise<any> {
    return await this.post('/patients/me/meals', data);
  }

  async getMyMeals(limit = 20): Promise<any[]> {
    try {
      return await this.get<any[]>(`/patients/me/meals?limit=${limit}`);
    } catch {
      return [];
    }
  }

  // Edge Food Worker & Nutrition Engine
  async lookupBarcode(barcode: string): Promise<any> {
    try {
      const res = await fetch(`${FOOD_WORKER_URL}/api/food/barcode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Offline / network failure
    }
    return {
      source: 'NOT_FOUND',
      food: null,
      servingPortions: [],
    };
  }

  async recognizeFoodImage(dishHint?: string): Promise<FoodVisionRecognitionResult> {
    try {
      const res = await fetch(`${FOOD_WORKER_URL}/api/food/vision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dishHint }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Offline / network failure
    }
    return {
      identifiedFood: dishHint || 'Food Item',
      confidence: dishHint ? 0.9 : 0.0,
      defaultPortionGrams: 150,
      portionBrackets: [
        { label: '100 g', grams: 100, calories: 150, protein: 8.0, carbs: 18.0, fat: 5.0 },
        { label: '150 g', grams: 150, calories: 225, protein: 12.0, carbs: 27.0, fat: 7.5, isDefault: true },
        { label: '200 g', grams: 200, calories: 300, protein: 16.0, carbs: 36.0, fat: 10.0 },
      ],
      requiresUserConfirmation: true,
    };
  }

  async parseVoiceLog(transcript: string): Promise<VoiceParseResponse> {
    try {
      const res = await fetch(`${FOOD_WORKER_URL}/api/food/voice-parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Offline / network failure
    }
    return {
      transcript,
      extractedItems: [
        {
          name: transcript.trim() || 'Logged Meal',
          quantity: 1,
          unit: 'portion',
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          imageUrl: '🍽️',
        },
      ],
      totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      requiresUserConfirmation: true,
    };
  }

  async confirmMeal(payload: {
    mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
    items: Array<{
      name: string;
      quantity: number;
      unit: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      imageUrl?: string;
    }>;
  }): Promise<any> {
    let workerResult: any = null;
    try {
      const res = await fetch(`${FOOD_WORKER_URL}/api/meals/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        workerResult = await res.json();
      }
    } catch {
      // Offline / local fallback
    }

    // Sync to NestJS patient database
    try {
      const totalCalories = payload.items.reduce((s, i) => s + (i.calories || 0), 0);
      const totalProtein = Math.round(payload.items.reduce((s, i) => s + (i.protein || 0), 0) * 10) / 10;
      const totalCarbs = Math.round(payload.items.reduce((s, i) => s + (i.carbs || 0), 0) * 10) / 10;
      const totalFat = Math.round(payload.items.reduce((s, i) => s + (i.fat || 0), 0) * 10) / 10;
      const mealName = payload.items.map((i) => i.name).join(', ') || payload.mealType;

      await this.logMeal({
        mealType: payload.mealType,
        name: mealName,
        calories: totalCalories,
        proteinGrams: totalProtein,
        carbsGrams: totalCarbs,
        fatGrams: totalFat,
      });
    } catch (err) {
      console.warn('Failed to sync meal to patient record:', err);
    }

    if (workerResult) return workerResult;

    return {
      success: true,
      message: 'Meal saved with immutable nutrient snapshot',
      meal: {
        id: `meal_${Date.now()}`,
        mealType: payload.mealType,
        mealTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        totalCalories: payload.items.reduce((s, i) => s + (i.calories || 0), 0),
        totalProtein: Math.round(payload.items.reduce((s, i) => s + (i.protein || 0), 0) * 10) / 10,
        totalCarbs: Math.round(payload.items.reduce((s, i) => s + (i.carbs || 0), 0) * 10) / 10,
        totalFat: Math.round(payload.items.reduce((s, i) => s + (i.fat || 0), 0) * 10) / 10,
        items: payload.items,
      },
    };
  }

  async getTodayMacroDashboard(): Promise<TodayMacroDashboard> {
    try {
      const res = await fetch(`${FOOD_WORKER_URL}/api/meals/today`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        await storage.setItem('cache_macro_dashboard', JSON.stringify(data));
        return data;
      }
    } catch {
      // Offline / local fallback
    }
    const cached = await storage.getItem('cache_macro_dashboard');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch { }
    }
    return {
      date: new Date().toISOString().split('T')[0] ?? '',
      totals: {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
      },
      targets: {
        calorieTarget: 2000,
        proteinTarget: 120,
        carbTarget: 220,
        fatTarget: 70,
      },
      meals: {
        breakfast: [],
        lunch: [],
        dinner: [],
        snacks: [],
      },
    };
  }

  // Vitals & Biomarkers
  async logVital(data: {
    type: string;
    value: number;
    unit: string;
    source?: string;
  }): Promise<any> {
    return this.post('/patients/me/vitals', data);
  }

  async getMyVitals(limit = 50): Promise<any[]> {
    return this.get<any[]>(`/patients/me/vitals?limit=${limit}`);
  }

  // Water Hydration
  async logWater(amountMl = 250): Promise<{ waterMl: number; waterGlasses: number }> {
    return this.post('/patients/me/water', { amountMl });
  }

  // Symptoms & Check-in
  async logSymptom(data: {
    symptomType: string;
    severity: string;
    freeText?: string;
  }): Promise<any> {
    return this.post('/patients/me/symptoms', data);
  }

  // Workouts & Movement
  async getMyWorkouts(limit = 20): Promise<any[]> {
    return this.get<any[]>(`/patients/me/workouts?limit=${limit}`);
  }

  async logWorkout(data: {
    sessionType: string;
    durationMinutes?: number;
    exercises?: string[];
  }): Promise<any> {
    return this.post('/patients/me/workouts', data);
  }

  // Care Team Messaging (Doctor & Nurse dedicated channels)
  async getMessages(channel: 'DOCTOR' | 'NURSE' = 'DOCTOR'): Promise<any[]> {
    return this.get<any[]>(`/patients/me/messages?channel=${channel}`);
  }

  async sendMessage(content: string, channel: 'DOCTOR' | 'NURSE' = 'DOCTOR'): Promise<any> {
    return this.post('/patients/me/messages', { content, channel });
  }

  // Access Logs & Auditing
  async getAccessLogs(): Promise<any[]> {
    return this.get<any[]>('/patients/me/access-logs');
  }

  // Data Export
  async exportMyData(): Promise<any> {
    return this.get('/patients/me/export');
  }

  // Pre-Visit Self-Check-in & Visit Scheduling
  async scheduleVisit(data: {
    patientId?: string;
    date?: string;
    timeSlot?: string;
    type?: string;
    notes?: string;
    targetSite?: string;
  }): Promise<any> {
    return this.post('/visits/schedule', data);
  }

  async administerInjection(visitId: string, site?: string): Promise<any> {
    return this.post(`/visits/${visitId}/administer-injection`, { site });
  }

  async approveVisitRequest(visitId: string, confirmedSlot?: string): Promise<any> {
    return this.post(`/visits/${visitId}/approve-request`, { confirmedSlot });
  }

  async confirmVisitDone(visitId: string, role?: 'PATIENT' | 'NURSE', site?: string): Promise<any> {
    return this.post(`/visits/${visitId}/confirm-done`, { role, site });
  }

  async patientConfirmDone(visitId: string): Promise<any> {
    return this.post(`/visits/${visitId}/patient-confirm-done`, {});
  }

  async nurseConfirmDone(visitId: string, site?: string): Promise<any> {
    return this.post(`/visits/${visitId}/nurse-confirm-done`, { site });
  }

  async patientConsultation() {
    return this.get<{request:null|{id:string;callMethod:string|null;dailyRoom:string|null;callJoinUrl:string|null;scheduledAt:string|null;clinician:{profile:{firstName:string;lastName:string}|null}|null}}>('/care-requests/me');
  }

  myShipments() {
    return this.get<{id:string;awbNumber:string|null;status:string;events:{id:string;timestamp:string;tempCelsius:number}[]}[]>('/patients/me/shipments');
  }

  async consultationJoinUrl() {
    const {request}=await this.patientConsultation();
    if(!request?.scheduledAt || request.callMethod!=='video')throw new Error('No video appointment is scheduled.');
    const url=request.dailyRoom ? (await this.post<{url:string}>('/care-operations/'+request.id+'/video',{})).url : request.callJoinUrl;
    if(!url || !url.startsWith('https://'))throw new Error('Your care team has not provided a meeting link yet.');
    return url;
  }

  async cancelVisit(visitId: string): Promise<any> {
    return this.post(`/visits/${visitId}/cancel`, {});
  }

  async submitPreVisitAnswers(answers: Record<string, any>): Promise<any> {
    return this.post('/patients/me/pre-visit', answers);
  }

  // Consent Management
  async getConsents(): Promise<any[]> {
    return this.get<any[]>('/consents');
  }

  async grantConsent(purpose: string): Promise<any> {
    return this.post('/consents', { purpose, version: '1.0' });
  }

  async revokeConsent(consentId: string): Promise<any> {
    return this.post(`/consents/${consentId}/revoke`);
  }

  // Device & Phone Tracker / Google Fit Sync
  async getMyDevices(): Promise<any[]> {
    return this.get<any[]>('/patients/me/devices');
  }

  async linkDevice(data: { provider: string; name: string; externalId?: string }): Promise<any> {
    return this.post('/patients/me/devices/link', data);
  }

  async syncDeviceSteps(data: { provider: string; steps: number; date?: string }): Promise<any> {
    return this.post('/patients/me/devices/sync-steps', data);
  }

  // Movement Protocol Library
  async getProtocolLibrary(): Promise<any[]> {
    return this.get<any[]>('/care-plans/protocols');
  }

  async selfAssignProtocol(protocolId: string): Promise<any> {
    return this.post('/care-plans/self-assign-protocol', { protocolId });
  }

  async addCustomProtocol(data: {
    protocolName: string;
    dailyStepTarget?: number;
    kneeFlexionLimit?: string;
    exercises: Array<{ name: string; prescription?: string; schedule?: string }>;
  }): Promise<any> {
    return this.post('/care-plans/custom-protocol', data);
  }

  // Workout Session Tracking (detailed per-exercise log)
  async logWorkoutSession(data: {
    protocolId?: string;
    protocolName?: string;
    exercises: Array<{
      name: string;
      setsCompleted: number;
      repsPerSet: number;
      durationSeconds?: number;
      notes?: string;
    }>;
    totalDurationMinutes: number;
    rpe?: number;
  }): Promise<any> {
    return this.post('/patients/me/workouts', {
      sessionType: data.protocolId || 'CUSTOM',
      durationMinutes: data.totalDurationMinutes,
      exercises: data.exercises.map((e) => e.name),
      rpe: data.rpe,
      protocolName: data.protocolName,
    });
  }

  // ── OPEN HEALTH SYNC (Wearables & Sensors Integration) ───────────────
  async getHealthSyncStatus(): Promise<any> {
    return this.get('/integrations/health-sync/status');
  }

  async getConnectedHealthDevices(): Promise<any> {
    return this.get('/integrations/health-sync/devices');
  }

  async linkHealthDevice(provider: string, deviceName?: string, syncMetadata?: Record<string, any>): Promise<any> {
    return this.post('/integrations/health-sync/link', {
      provider,
      deviceName,
      syncMetadata,
    });
  }

  async unlinkHealthDevice(provider: string): Promise<any> {
    return this.post('/integrations/health-sync/unlink', { provider });
  }

  async ingestWearableMetrics(data: {
    provider: string;
    steps?: number;
    heartRate?: number;
    systolic?: number;
    diastolic?: number;
    weightKg?: number;
    sleepMinutes?: number;
    measuredAt?: string;
  }): Promise<any> {
    return this.post('/integrations/health-sync/ingest', data);
  }
}

export const api = new ApiClient();
