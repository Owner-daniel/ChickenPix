// Formata um valor em centavos (inteiro) para "R$ 1.234,56"
export const formatarMoeda = (centavos) => {
    const s = String(Math.max(0, Number(centavos) || 0)).padStart(3, '0');
    const inteiro = s.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `R$ ${inteiro},${s.slice(-2)}`;
};

// Mascara o CPF mostrando só os 6 dígitos do meio: ***.676.676-**
export const mascararCpf = (cpf) => {
    const d = String(cpf || '').replace(/\D/g, '');
    if (d.length !== 11) return '—';
    return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
};

// "Rayn Gosling" -> "RG"
export const iniciais = (nome = '') =>
    nome
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('');