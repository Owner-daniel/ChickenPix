const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8081';

export async function cadastrarUsuario(payload) {
    const response = await fetch(`${API_URL}/usuarios`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || data.mensagem || data.erro || `Erro HTTP ${response.status} ao cadastrar usuário.`
        );
    }

    return data;
}

export async function fazerLogin({ email, senha }) {
    const response = await fetch(`${API_URL}/usuarios/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, senha }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || data.mensagem || data.erro || 'E-mail ou senha inválidos.');
    }

    return data;
}