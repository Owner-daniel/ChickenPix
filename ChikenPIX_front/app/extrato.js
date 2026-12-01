import { useState, useCallback, useMemo } from 'react';
import {
    StyleSheet,
    StatusBar,
    ScrollView,
    RefreshControl,
    Text,
    View,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';

import ItemTransacao from '../src/components/ItemTransacao';
import { useSessao } from '../src/context/SessaoContext';
import { buscarExtrato } from '../src/services/pixService';

function dataDaTransacao(t) {
    const d = new Date(t?.dataHora);
    return Number.isNaN(d.getTime()) ? null : d;
}

function agruparPorDia(lista) {
    const grupos = {};
    lista.forEach((item) => {
        const data = dataDaTransacao(item);
        const chave = data
            ? data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
            : 'Sem data';
        if (!grupos[chave]) grupos[chave] = [];
        grupos[chave].push(item);
    });
    return Object.entries(grupos);
}

export default function Extrato() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { sessao } = useSessao();

    const numeroConta =
        (params?.numeroConta ? String(params.numeroConta) : '') ||
        (params?.origem ? String(params.origem) : '') ||
        String(sessao?.conta?.numeroConta || sessao?.numeroConta || '');

    const [transacoes, setTransacoes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [erro, setErro] = useState(null);

    const handleVoltar = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace({
                pathname: '/home',
                params: { numeroConta },
            });
        }
    };

    const carregarExtrato = useCallback(async () => {
        if (!numeroConta) {
            setTransacoes([]);
            return;
        }

        setLoading(true);
        setErro(null);

        try {
            const resposta = await buscarExtrato(numeroConta);
            const lista = Array.isArray(resposta) ? resposta : resposta?.content ?? [];
            const ordenada = [...lista].sort(
                (a, b) => (dataDaTransacao(b)?.getTime() ?? 0) - (dataDaTransacao(a)?.getTime() ?? 0)
            );
            setTransacoes(ordenada);
        } catch (err) {
            setErro(err.message || 'Não foi possível carregar o extrato.');
        } finally {
            setLoading(false);
        }
    }, [numeroConta]);

    useFocusEffect(
        useCallback(() => {
            carregarExtrato();
        }, [carregarExtrato])
    );

    const grupos = useMemo(() => agruparPorDia(transacoes), [transacoes]);

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            <View style={styles.topo}>
                <TouchableOpacity onPress={handleVoltar} style={styles.voltar}>
                    <Text style={styles.voltarTexto}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.topoTitulo}>Extrato</Text>
            </View>

            <View style={styles.separador} />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={loading}
                        onRefresh={carregarExtrato}
                        colors={['#00A88F']}
                        tintColor="#00A88F"
                    />
                }
            >
                {erro && (
                    <View style={styles.avisoBox}>
                        <Text style={styles.avisoTexto}>{erro}</Text>
                    </View>
                )}

                {!loading && transacoes.length === 0 && !erro && (
                    <Text style={styles.vazio}>Nenhuma transação encontrada.</Text>
                )}

                {grupos.map(([dia, itens]) => (
                    <View key={dia} style={styles.grupo}>
                        <Text style={styles.dataGrupo}>{dia}</Text>

                        {itens.map((item, idx) => (
                            <View key={item.id ?? idx} style={styles.linhaWrap}>
                                <ItemTransacao item={item} mostrarStatus />
                            </View>
                        ))}
                    </View>
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    topo: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
        paddingTop: 12,
    },
    voltar: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    voltarTexto: { color: '#000000', fontSize: 36, lineHeight: 36 },
    topoTitulo: {
        color: '#000000',
        fontSize: 26,
        fontWeight: '700',
        marginTop: 12,
        marginBottom: 16,
    },
    separador: { height: 1, backgroundColor: '#EEEEEE' },
    scrollContent: { paddingBottom: 40 },
    avisoBox: {
        marginHorizontal: 20,
        marginTop: 12,
        padding: 10,
        borderRadius: 8,
        backgroundColor: '#BCEBE3',
    },
    avisoTexto: { color: '#000000', fontSize: 13, fontWeight: '600' },
    vazio: {
        textAlign: 'center',
        color: '#6B6B6B',
        fontSize: 14,
        marginTop: 40,
    },
    grupo: { paddingHorizontal: 20, paddingTop: 20 },
    dataGrupo: {
        color: '#000000',
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 8,
        textTransform: 'capitalize',
    },
    linhaWrap: {
        borderBottomWidth: 1,
        borderBottomColor: '#F2F2F2',
    },
});