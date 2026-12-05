import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSessao } from '../context/SessaoContext';

export const COR = {
    verde: '#00A88E',
    claro: '#BCEBE3',
    fundoCard: '#EEF9F6',
    texto: '#000000',
    cinza: '#8A8A8A',
    erro: '#D9534F',
};

// Garante que só admin veja a tela. Retorna a sessão ou null.
export function useAdmin() {
    const router = useRouter();
    const { sessao } = useSessao();
    const ok = sessao?.perfil === 'ADMIN';

    useEffect(() => {
        if (!ok) router.replace('/admin/login');
    }, [ok]);

    return ok ? sessao : null;
}

export const cardStyle = {
    backgroundColor: COR.fundoCard,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
};

export function Botao({ texto, onPress, secundario = false, perigo = false, pequeno = false }) {
    const fundo = perigo ? COR.erro : secundario ? '#FFFFFF' : COR.verde;
    const borda = secundario ? COR.verde : fundo;
    const cor = secundario ? COR.verde : '#FFFFFF';

    return (
        <TouchableOpacity
            onPress={onPress}
            style={[
                styles.botao,
                pequeno && styles.botaoPequeno,
                { backgroundColor: fundo, borderColor: borda },
            ]}
        >
            <Text style={[styles.botaoTexto, { color: cor }]}>{texto}</Text>
        </TouchableOpacity>
    );
}

export function formatarValor(valor) {
    return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

export function formatarData(data) {
    if (!data) return '-';
    const d = new Date(data);
    return isNaN(d) ? data : d.toLocaleString('pt-BR');
}

export default function AdminLayout({ titulo, children }) {
    const router = useRouter();

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topo}>
                <TouchableOpacity onPress={() => router.back()} style={styles.voltar}>
                    <Text style={styles.seta}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.titulo}>{titulo}</Text>
            </View>
            <View style={styles.corpo}>{children}</View>
        </SafeAreaView>
    );
}

export const estilo = StyleSheet.create({
    nome: { fontSize: 16, fontWeight: '600', color: COR.texto },
    detalhe: { fontSize: 14, color: '#555555', marginTop: 2 },
    vazio: { textAlign: 'center', color: COR.cinza, marginTop: 24 },
    rotulo: { fontSize: 14, color: COR.cinza, marginTop: 8, marginBottom: 4 },
    input: {
        backgroundColor: '#EEF3FB',
        borderRadius: 8,
        paddingHorizontal: 14,
        height: 50,
        fontSize: 16,
        marginBottom: 8,
    },
});

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    topo: { paddingHorizontal: 24, paddingTop: 12 },
    voltar: { alignSelf: 'flex-start', paddingVertical: 6 },
    seta: { fontSize: 34, color: COR.texto },
    titulo: { fontSize: 24, fontWeight: 'bold', color: COR.texto, marginTop: 4, marginBottom: 16 },
    corpo: { flex: 1, paddingHorizontal: 24 },
    botao: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    botaoPequeno: { paddingVertical: 8, paddingHorizontal: 12 },
    botaoTexto: { fontWeight: '600', fontSize: 15 },
});