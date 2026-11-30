import { apiRequest } from './api';

// Passando pelo apiRequest, as mensagens de erro do back (texto puro) chegam até a tela.
export function cadastrarUsuario(payload) {
    return apiRequest('/usuarios', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export function fazerLogin({ email, senha }) {
    return apiRequest('/usuarios/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha }),
    });
}
