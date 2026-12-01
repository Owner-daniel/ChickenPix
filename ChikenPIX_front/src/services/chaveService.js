import { apiRequest } from './api';

export async function consultarChave(chave) {
    const data = await apiRequest(`/chavespix/consultar?valor=${encodeURIComponent(chave)}`);
    return { nome: data.nome, cpf: data.cpf || '', tipo: data.tipo || '' };
}
