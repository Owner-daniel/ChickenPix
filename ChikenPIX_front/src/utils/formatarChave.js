const soDigitos = (s) => String(s || '').replace(/\D/g, '');

// Valida CPF pelos dígitos verificadores (serve para diferenciar CPF de telefone com 11 dígitos)
export const cpfValido = (valor) => {
    const d = soDigitos(valor);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    const digito = (base) => {
        let soma = 0;
        for (let i = 0; i < base; i++) soma += Number(d[i]) * (base + 1 - i);
        const r = (soma * 10) % 11;
        return r === 10 ? 0 : r;
    };
    return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
};

const fmtCpf = (d) => `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
const fmtCnpj = (d) =>
    `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
const fmtTelefone = (d) =>
    d.length === 11
        ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
        : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;

export const formatarChave = (chave, tipo = '') => {
    const original = String(chave || '').trim();
    if (!original) return '';
    const t = String(tipo).toLowerCase();
    const d = soDigitos(original);

    if (t === 'email' || original.includes('@')) return original;
    if (t === 'aleatoria' || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(original)) return original;

    if (t === 'cpf') return d.length === 11 ? fmtCpf(d) : original;
    if (t === 'cnpj') return d.length === 14 ? fmtCnpj(d) : original;
    if (t === 'telefone' || t === 'celular') {
        const local = d.length > 11 && d.startsWith('55') ? d.slice(2) : d;
        return local.length === 10 || local.length === 11 ? fmtTelefone(local) : original;
    }

    if (d.length === 14) return fmtCnpj(d);
    if (d.length === 11) return cpfValido(d) ? fmtCpf(d) : fmtTelefone(d);
    if (d.length === 10) return fmtTelefone(d);
    return original;
};

// "MARIA DA SILVA SOUZA" -> "Maria da Silva Souza"
export const formatarNome = (nome = '') => {
    const minusculas = ['da', 'de', 'do', 'das', 'dos', 'e'];
    return String(nome)
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map((p, i) => (i > 0 && minusculas.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
        .join(' ');
};

export const mascararEntrada = (tipo, texto) => {
    const t = String(tipo || '').toLowerCase();

    if (t === 'email') return String(texto || '').replace(/\s/g, '').toLowerCase();

    const d = soDigitos(texto);

    if (t === 'cpf') {
        const x = d.slice(0, 11);
        if (x.length <= 3) return x;
        if (x.length <= 6) return `${x.slice(0, 3)}.${x.slice(3)}`;
        if (x.length <= 9) return `${x.slice(0, 3)}.${x.slice(3, 6)}.${x.slice(6)}`;
        return `${x.slice(0, 3)}.${x.slice(3, 6)}.${x.slice(6, 9)}-${x.slice(9)}`;
    }

    if (t === 'cnpj') {
        const x = d.slice(0, 14);
        if (x.length <= 2) return x;
        if (x.length <= 5) return `${x.slice(0, 2)}.${x.slice(2)}`;
        if (x.length <= 8) return `${x.slice(0, 2)}.${x.slice(2, 5)}.${x.slice(5)}`;
        if (x.length <= 12) return `${x.slice(0, 2)}.${x.slice(2, 5)}.${x.slice(5, 8)}/${x.slice(8)}`;
        return `${x.slice(0, 2)}.${x.slice(2, 5)}.${x.slice(5, 8)}/${x.slice(8, 12)}-${x.slice(12)}`;
    }

    if (t === 'telefone') {
        const x = d.slice(0, 11);
        if (x.length === 0) return '';
        if (x.length <= 2) return `(${x}`;
        if (x.length <= 6) return `(${x.slice(0, 2)}) ${x.slice(2)}`;
        if (x.length <= 10) return `(${x.slice(0, 2)}) ${x.slice(2, 6)}-${x.slice(6)}`;
        return `(${x.slice(0, 2)}) ${x.slice(2, 7)}-${x.slice(7)}`;
    }

    return String(texto || '');
};
