const memoriaUltimaVista = new Map();

let asyncStorageModule = null;
try {
    // eslint-disable-next-line global-require
    asyncStorageModule = require('@react-native-async-storage/async-storage').default;
} catch (_) {
    asyncStorageModule = null;
}

export function obterChaveNotificacao(item, index = 0) {
    if (!item) return null;
    if (item.id != null) return `id:${item.id}`;
    return `item:${item.transacaoId || ''}:${item.criadaEm || ''}:${item.mensagem || ''}:${index}`;
}

export function obterChaveNotificacaoMaisRecente(lista) {
    if (!Array.isArray(lista) || lista.length === 0) return null;
    return obterChaveNotificacao(lista[0], 0);
}

export async function obterUltimaNotificacaoVista(numeroConta) {
    if (!numeroConta) return null;
    const chaveStorage = `chickenpix:ultima_notif_vista:${String(numeroConta)}`;

    if (asyncStorageModule?.getItem) {
        try {
            const valor = await asyncStorageModule.getItem(chaveStorage);
            if (valor) return valor;
        } catch (_) {
            // Fallback para memória
        }
    }

    return memoriaUltimaVista.get(chaveStorage) || null;
}

export async function salvarUltimaNotificacaoVista(numeroConta, chaveNotificacao) {
    if (!numeroConta || !chaveNotificacao) return;
    const chaveStorage = `chickenpix:ultima_notif_vista:${String(numeroConta)}`;

    memoriaUltimaVista.set(chaveStorage, String(chaveNotificacao));

    if (asyncStorageModule?.setItem) {
        try {
            await asyncStorageModule.setItem(chaveStorage, String(chaveNotificacao));
        } catch (_) {
            // Mantém em memória na sessão atual
        }
    }
}