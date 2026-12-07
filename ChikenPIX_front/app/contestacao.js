import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    Modal,
    Pressable,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
    RefreshControl,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';

import ItemTransacao from '../src/components/ItemTransacao';
import { useSessao } from '../src/context/SessaoContext';
import { buscarExtrato } from '../src/services/pixService';
import { criarContestacao, listarMinhasContestacoes } from '../src/services/contestacaoService';

const VERDE = '#00A88F';
const VERDE_CLARO = '#BCEBE3';
const VERMELHO = '#D32F2F';
const AMBAR = '#E69100';
const LIMITE_MOTIVO = 500;

const formatarValor = (valor) =>
    Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatarData = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR');
};

const tempo = (t) => {
    const d = new Date(t?.dataHora);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

const SELOS = {
    PENDENTE: { texto: 'Contestação em análise', cor: AMBAR },
    ACEITA: { texto: 'Contestação aceita — valor estornado', cor: VERDE },
    NEGADA: { texto: 'Contestação negada', cor: VERMELHO },
};

export default function Contestacao() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { sessao } = useSessao();

    const usuarioId = sessao?.id;
    const numeroConta =
        (params?.numeroConta ? String(params.numeroConta) : '') ||
        (params?.origem ? String(params.origem) : '') ||
        String(sessao?.conta?.numeroConta || sessao?.numeroConta || '');

    const [transacoes, setTransacoes] = useState([]);
    const [contestacoes, setContestacoes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [erro, setErro] = useState(null);

    const [selecionada, setSelecionada] = useState(null); // transação aberta no modal
    const [motivo, setMotivo] = useState('');
    const [erroModal, setErroModal] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const [aviso, setAviso] = useState(null); // { tipo: 'sucesso' | 'erro', texto }

    const voltar = () => {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/home', params: { numeroConta } });
    };

    const carregar = useCallback(async () => {
        if (!numeroConta || !usuarioId) {
            setErro('Sessão expirada. Faça login novamente.');
            return;
        }
        setLoading(true);
        setErro(null);
        try {
            const [extrato, minhas] = await Promise.all([
                buscarExtrato(numeroConta),
                listarMinhasContestacoes(usuarioId),
            ]);
            setTransacoes(Array.isArray(extrato) ? extrato : extrato?.content ?? []);
            setContestacoes(Array.isArray(minhas) ? minhas : []);
        } catch (e) {
            setErro(e.message || 'Não foi possível carregar suas transações.');
        } finally {
            setLoading(false);
        }
    }, [numeroConta, usuarioId]);

    useFocusEffect(
        useCallback(() => {
            carregar();
        }, [carregar])
    );

    // O aviso some sozinho
    useEffect(() => {
        if (!aviso) return;
        const t = setTimeout(() => setAviso(null), 4000);
        return () => clearTimeout(t);
    }, [aviso]);

    // Contestação mais recente de cada transação (a lista já vem da mais recente para a mais antiga)
    const ultimaPorTransacao = useMemo(() => {
        const mapa = {};
        contestacoes.forEach((c) => {
            if (!mapa[c.transacaoId]) mapa[c.transacaoId] = c;
        });
        return mapa;
    }, [contestacoes]);

    // Só Pix enviados podem ser contestados. Os já contestados continuam na lista para mostrar o andamento.
    const lista = useMemo(
        () =>
            transacoes
                .filter(
                    (t) =>
                        t.direcao === 'ENVIADO' &&
                        t.tipo === 'PIX_ENVIADO' &&
                        (t.status === 'CONCLUIDA' || ultimaPorTransacao[t.id])
                )
                .sort((a, b) => tempo(b) - tempo(a)),
        [transacoes, ultimaPorTransacao]
    );

    function abrirModal(transacao) {
        setMotivo('');
        setErroModal(null);
        setSelecionada(transacao);
    }

    function fecharModal() {
        if (enviando) return;
        setSelecionada(null);
    }

    async function enviar() {
        const texto = motivo.trim();
        if (!texto) {
            setErroModal('Informe o motivo da contestação.');
            return;
        }
        setEnviando(true);
        setErroModal(null);
        try {
            const nova = await criarContestacao(usuarioId, selecionada.id, texto);
            setContestacoes((atual) => [nova, ...atual]);
            setSelecionada(null);
            setAviso({
                tipo: 'sucesso',
                texto: 'Contestação enviada! Ela será analisada pelo administrador.',
            });
        } catch (e) {
            setErroModal(e.message || 'Não foi possível enviar a contestação.');
        } finally {
            setEnviando(false);
        }
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            <View style={styles.topo}>
                <TouchableOpacity onPress={voltar} style={styles.voltar}>
                    <Text style={styles.voltarTexto}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.titulo}>Contestar transação</Text>
                <Text style={styles.subtitulo}>
                    Escolha o Pix que deseja contestar e explique o motivo.
                </Text>
            </View>

            <View style={styles.separador} />

            {aviso && (
                <View
                    style={[
                        styles.aviso,
                        { backgroundColor: aviso.tipo === 'sucesso' ? VERDE : VERMELHO },
                    ]}
                >
                    <Text style={styles.avisoTexto}>{aviso.texto}</Text>
                </View>
            )}

            {erro && (
                <View style={styles.erroBox}>
                    <Text style={styles.erroTexto}>{erro}</Text>
                </View>
            )}

            <FlatList
                data={lista}
                keyExtractor={(t) => String(t.id)}
                contentContainerStyle={styles.lista}
                refreshControl={
                    <RefreshControl
                        refreshing={loading}
                        onRefresh={carregar}
                        colors={[VERDE]}
                        tintColor={VERDE}
                    />
                }
                ListEmptyComponent={
                    !loading && !erro ? (
                        <Text style={styles.vazio}>
                            Nenhum Pix enviado disponível para contestação.
                        </Text>
                    ) : null
                }
                renderItem={({ item }) => {
                    const c = ultimaPorTransacao[item.id];
                    const selo = c ? SELOS[c.status] : null;
                    const podeContestar = item.status === 'CONCLUIDA' && (!c || c.status === 'NEGADA');

                    return (
                        <View style={styles.card}>
                            <ItemTransacao item={item} mostrarStatus />
                            <Text style={styles.data}>{formatarData(item.dataHora)}</Text>

                            {selo && (
                                <Text style={[styles.selo, { color: selo.cor }]}>{selo.texto}</Text>
                            )}

                            {podeContestar && (
                                <TouchableOpacity
                                    style={styles.botaoContestar}
                                    activeOpacity={0.8}
                                    onPress={() => abrirModal(item)}
                                >
                                    <Text style={styles.botaoContestarTexto}>
                                        {c ? 'Contestar novamente' : 'Contestar'}
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                }}
            />

            <Modal
                visible={!!selecionada}
                transparent
                animationType="fade"
                onRequestClose={fecharModal}
            >
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Pressable style={styles.fundo} onPress={fecharModal}>
                        {/* O Pressable interno impede que tocar no cartão feche o modal */}
                        <Pressable style={styles.modal} onPress={() => {}}>
                            <Text style={styles.modalTitulo}>Contestar transação</Text>
                            <Text style={styles.modalResumo}>
                                {formatarValor(selecionada?.valor)} para {selecionada?.contraparteNome}
                            </Text>

                            <Text style={styles.rotulo}>Justificativa</Text>
                            <TextInput
                                style={styles.input}
                                value={motivo}
                                onChangeText={(t) => {
                                    setMotivo(t);
                                    if (erroModal) setErroModal(null);
                                }}
                                placeholder="Explique por que você está contestando este Pix"
                                placeholderTextColor="#9A9A9A"
                                multiline
                                numberOfLines={5}
                                maxLength={LIMITE_MOTIVO}
                                textAlignVertical="top"
                                editable={!enviando}
                            />
                            <Text style={styles.contador}>
                                {motivo.length}/{LIMITE_MOTIVO}
                            </Text>

                            {erroModal && <Text style={styles.erroModal}>{erroModal}</Text>}

                            <TouchableOpacity
                                style={[styles.botaoPrimario, enviando && { opacity: 0.6 }]}
                                activeOpacity={0.8}
                                onPress={enviar}
                                disabled={enviando}
                            >
                                <Text style={styles.botaoPrimarioTexto}>
                                    {enviando ? 'Enviando...' : 'Enviar contestação'}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.botaoSecundario}
                                activeOpacity={0.8}
                                onPress={fecharModal}
                                disabled={enviando}
                            >
                                <Text style={styles.botaoSecundarioTexto}>Cancelar</Text>
                            </TouchableOpacity>
                        </Pressable>
                    </Pressable>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    topo: { paddingHorizontal: 20, paddingTop: 12 },
    voltar: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-start' },
    voltarTexto: { color: '#000000', fontSize: 36, lineHeight: 36 },
    titulo: { color: '#000000', fontSize: 26, fontWeight: '700', marginTop: 12 },
    subtitulo: { color: '#6B6B6B', fontSize: 14, marginTop: 6, marginBottom: 16 },
    separador: { height: 1, backgroundColor: '#EEEEEE' },

    aviso: { marginHorizontal: 20, marginTop: 12, borderRadius: 10, padding: 12 },
    avisoTexto: { color: '#FFFFFF', fontWeight: '600', textAlign: 'center' },
    erroBox: {
        marginHorizontal: 20,
        marginTop: 12,
        padding: 10,
        borderRadius: 8,
        backgroundColor: VERDE_CLARO,
    },
    erroTexto: { color: '#000000', fontSize: 13, fontWeight: '600' },

    lista: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
    vazio: { textAlign: 'center', color: '#6B6B6B', fontSize: 14, marginTop: 40 },
    card: {
        borderBottomWidth: 1,
        borderBottomColor: '#F2F2F2',
        paddingBottom: 12,
        marginBottom: 4,
    },
    data: { color: '#6B6B6B', fontSize: 12, marginLeft: 62 },
    selo: { fontSize: 13, fontWeight: '600', marginLeft: 62, marginTop: 6 },
    botaoContestar: {
        alignSelf: 'flex-start',
        marginLeft: 62,
        marginTop: 10,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: VERDE,
    },
    botaoContestarTexto: { color: VERDE, fontWeight: '600', fontSize: 14 },

    fundo: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modal: {
        width: '100%',
        maxWidth: 440,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
    },
    modalTitulo: { fontSize: 20, fontWeight: 'bold', color: '#000000' },
    modalResumo: { fontSize: 15, color: '#555555', marginTop: 6, marginBottom: 14 },
    rotulo: { fontSize: 14, color: '#6B6B6B', marginBottom: 6 },
    input: {
        backgroundColor: '#EEF3FB',
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        minHeight: 110,
        color: '#000000',
    },
    contador: { alignSelf: 'flex-end', color: '#9A9A9A', fontSize: 12, marginTop: 4 },
    erroModal: { color: VERMELHO, fontSize: 13, fontWeight: '600', marginTop: 8 },
    botaoPrimario: {
        backgroundColor: VERDE,
        borderRadius: 10,
        paddingVertical: 13,
        alignItems: 'center',
        marginTop: 14,
    },
    botaoPrimarioTexto: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
    botaoSecundario: {
        borderWidth: 1,
        borderColor: VERDE,
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 8,
    },
    botaoSecundarioTexto: { color: VERDE, fontWeight: '600', fontSize: 15 },
});
