import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSessao } from '../../src/context/SessaoContext';
import { useAdmin, COR } from '../../src/components/adminLayout';

const SECOES = [
    {
        titulo: 'Gestão',
        itens: [
            { titulo: 'Contas bloqueadas', descricao: 'Desbloquear contas por fraude', rota: '/admin/contas-bloqueadas' },
            { titulo: 'Chaves Pix por CPF', descricao: 'Suspender chaves de um usuário', rota: '/admin/chaves' },
        ],
    },
    {
        titulo: 'Relatórios',
        itens: [
            { titulo: 'Transações por usuário', descricao: 'Extrato de um usuário específico', rota: '/admin/relatorio-usuario' },
            { titulo: 'Transações por data', descricao: 'Movimentações de um dia', rota: '/admin/relatorio-data' },
        ],
    },
    {
        titulo: 'Suporte',
        itens: [
            // { titulo: 'Contestações Pix', descricao: 'Aceitar ou negar pedidos de estorno', rota: '/admin/contestacoes' },
            { titulo: 'Histórico de atividades', descricao: 'Logins, transferências e alterações', rota: '/admin/atividades' },
        ],
    },
];

export default function AdminHome() {
    const router = useRouter();
    const { encerrarSessao } = useSessao();
    const admin = useAdmin();

    if (!admin) return null;

    function sair() {
        encerrarSessao();
        router.replace('/admin/login');
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.cabecalho}>
                <Text style={styles.saudacao}>Olá, {admin.nome}</Text>
                <TouchableOpacity onPress={sair}>
                    <Text style={styles.sair}>Sair</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.conteudo}>
                {SECOES.map((secao) => (
                    <View key={secao.titulo} style={styles.secao}>
                        <Text style={styles.tituloSecao}>{secao.titulo}</Text>
                        {secao.itens.map((item, i) => (
                            <TouchableOpacity
                                key={item.rota}
                                style={[styles.item, i === secao.itens.length - 1 && styles.itemUltimo]}
                                onPress={() => router.push(item.rota)}
                            >
                                <View style={styles.textos}>
                                    <Text style={styles.itemTitulo}>{item.titulo}</Text>
                                    <Text style={styles.itemDescricao}>{item.descricao}</Text>
                                </View>
                                <Text style={styles.seta}>›</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    cabecalho: {
        backgroundColor: COR.verde,
        paddingTop: 24,
        paddingBottom: 24,
        paddingHorizontal: 20,
    },
    saudacao: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
    sair: { color: '#FFFFFF', marginTop: 8, fontWeight: '600' },
    conteudo: { paddingBottom: 40 },
    secao: { marginTop: 24 },
    tituloSecao: {
        fontSize: 14,
        fontWeight: '600',
        color: COR.cinza,
        paddingHorizontal: 20,
        marginBottom: 4,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
    },
    itemUltimo: { borderBottomWidth: 0 },
    textos: { flex: 1 },
    itemTitulo: { fontSize: 16, fontWeight: '600', color: COR.texto },
    itemDescricao: { fontSize: 13, color: COR.cinza, marginTop: 2 },
    seta: { fontSize: 26, color: COR.texto, marginLeft: 12 },
});