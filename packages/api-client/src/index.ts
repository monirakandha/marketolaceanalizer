import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// Default configuration can be overridden by the host app (web or extension)
let apiClientInstance: AxiosInstance | null = null;

export interface ApiClientConfig {
    baseURL: string;
    getToken?: () => Promise<string | null> | string | null;
}

export function initializeApiClient(config: ApiClientConfig): AxiosInstance {
    const instance = axios.create({
        baseURL: config.baseURL,
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        },
        withCredentials: true, // Needed if using cookie-based Sanctum auth
    });

    instance.interceptors.request.use(async (reqConfig: InternalAxiosRequestConfig) => {
        if (config.getToken) {
            const token = await config.getToken();
            if (token) {
                reqConfig.headers.Authorization = `Bearer ${token}`;
            }
        }
        return reqConfig;
    });

    instance.interceptors.response.use(
        (response: AxiosResponse) => response,
        (error) => {
            // Handle global API errors (e.g., 401 Unauthorized)
            if (error.response?.status === 401) {
                console.error('MarketRank API: Unauthorized');
                // You could emit an event here to notify the UI to log out
            }
            return Promise.reject(error);
        }
    );

    apiClientInstance = instance;
    return instance;
}

export function getApiClient(): AxiosInstance {
    if (!apiClientInstance) {
        throw new Error('ApiClient not initialized. Call initializeApiClient first.');
    }
    return apiClientInstance;
}
