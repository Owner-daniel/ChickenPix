const API_URL =
    process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8081';

export async function apiFetch<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${API_URL}${endpoint}`);

    if (!response.ok) {
        throw new Error(`Erro HTTP: ${response.status}`);
    }

    return response.json();
}