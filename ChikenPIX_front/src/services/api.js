export const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8081';

export async function apiRequest(path, options = {}) {
    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {}),
            },
        });
    } catch {
        const erro = new Error('Não foi possível conectar ao servidor. Verifique se ele está no ar.');
        erro.status = 0;
        throw erro;
    }

    const rawText = await response.text();
    let parsedData = null;

    if (rawText) {
        try {
            parsedData = JSON.parse(rawText);
        } catch {
            parsedData = rawText;
        }
    }

    if (!response.ok) {
        const errorMessage =
            (parsedData && typeof parsedData === 'object' && (parsedData.message || parsedData.error)) ||
            (typeof parsedData === 'string' && parsedData) ||
            `Erro na requisição (HTTP ${response.status})`;

        const erro = new Error(errorMessage);
        erro.status = response.status;
        throw erro;
    }

    return parsedData;
}
