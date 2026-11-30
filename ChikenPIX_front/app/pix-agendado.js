import React, { useState, useCallback } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    FlatList,
    Alert,
    TextInput,
    ActivityIndicator,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';
import { listarTransacoes, cancelarTransacao } from '../src/services/pixService';

const AGENDAMENTOS_MOCK = [
    {
        id: 'mock-1',
        destinatario: 'Rainam Maia Santos Souza',
        chavePix: '12367667600',
        valor: 120.5,
        dataAgendada: '15/12/2026',
        isMock: true,
    },
    {
        id: 'mock-2',
        destinatario: 'David Oliveira',
        chavePix: 'david@email.com',
        valor: 45.0,
        dataAgendada: '22/12/2026',
        isMock: true,
    },
];

function formatarMoeda(valor) {
    return Number(valor ?? 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });
}

function formatarInputData(texto) {
    const digitos = String(texto ?? '').replace(/\D/g, '').slice(0, 8);
    if (digitos.length <= 2) return digitos;
    if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
    return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

function formatarDataExibicao(valorData) {
    if (!valorData) return 'Data não informada';
    const str = String(valorData).trim();

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
        return str;
    }

    const data = new Date(str);
    if (Number.isNaN(data.getTime())) return str;

    return data.toLocaleDateString('pt-BR');
}

function normalizarAgendamento(transacao) {
    const destinoNome =
        transacao?.destinatario ||
        transacao?.destino?.usuario?.nome ||
        transacao?.destino?.nome ||
        transacao?.chaveDestino ||
        'Destinatário';

    const chave =
        transacao?.chavePix ||
        transacao?.chaveDestino ||
        transacao?.destino?.numeroConta ||
        '—';

    return {
        id: String(transacao?.id ?? transacao?.transacaoId ?? Math.random()),
        destinatario: destinoNome,
        chavePix: chave,
        valor: Number(transacao?.valor ?? 0),
        dataAgendada: formatarDataExibicao(
            transacao?.dataAgendada || transacao?.dataAgendamento || transacao?.dataHora
        ),
        isMock: false,
    };
}

function validarDataFutura(dataStr) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dataStr ?? '').trim());
    if (!match) {
        return { valida: false, mensagem: 'Use o formato DD/MM/AAAA (ex.: 15/12/2026).' };
    }

    const dia = Number(match[1]);
    const mes = Number(match[2]);
    const ano = Number(match[3]);

    const dataInformada = new Date(ano, mes - 1, dia);
    if (
        dataInformada.getFullYear() !== ano ||
        dataInformada.getMonth() !== mes - 1 ||
        dataInformada.getDate() !== dia
    ) {
        return { valida: false, mensagem: 'Informe uma data de calendário válida.' };
    }

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    dataInformada.setHours(0, 0, 0, 0);

    if (dataInformada <= hoje) {
        return {
            valida: false,
            mensagem: 'A data do Pix agendado precisa ser uma data futura.',
        };
    }

    return { valida: true };
}

export default function PixAgendado() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const origem = params?.origem ? String(params.origem).trim() : '';

    const [agendamentos, setAgendamentos] = useState(AGENDAMENTOS_MOCK);
    const [carregando, setCarregando] = useState(false);
    const [dataAgendamento, setDataAgendamento] = useState('');
    const [erroData, setErroData] = useState('');
    const [erroLista, setErroLista] = useState('');
    const [cancelandoId, setCancelandoId] = useState(null);

    const carregarAgendamentos = useCallback(async () => {
        setCarregando(true);
        setErroLista('');
        try {
            const resposta = await listarTransacoes();
            const listaBruta = Array.isArray(resposta)
                ? resposta
                : resposta?.transacoes ?? resposta?.content ?? [];

            const filtradas = listaBruta.filter((t) => {
                const statusOk = t?.status === 'AGENDADA';
                if (!statusOk) return false;
                if (!origem) return true;
                const contaOrigemTransacao = t?.origem?.numeroConta || t?.numeroContaOrigem;
                return !contaOrigemTransacao || String(contaOrigemTransacao) === origem;
            });

            if (filtradas.length > 0) {
                setAgendamentos(filtradas.map(normalizarAgendamento));
            } else {
                setAgendamentos(AGENDAMENTOS_MOCK);
            }
        } catch (err) {
            console.warn('Fallback mock ativado ao listar transações:', err?.message);
            setAgendamentos(AGENDAMENTOS_MOCK);
        } finally {
            setCarregando(false);
        }
    }, [origem]);

    useFocusEffect(
        useCallback(() => {
            carregarAgendamentos();
        }, [carregarAgendamentos])
    );

    const handleConfirmarAgendamento = () => {
        const validacao = validarDataFutura(dataAgendamento);
        if (!validacao.valida) {
            setErroData(validacao.mensagem);
            if (Platform.OS !== 'web') {
                Alert.alert('Data inválida', validacao.mensagem);
            }
            return;
        }

        setErroData('');
        const dataConfirmada = dataAgendamento.trim();

        router.push({
            pathname: '/transferir',
            params: {
                ...params,
                origem,
                agendado: 'true',
                dataAgendamento: dataConfirmada,
            },
        });
    };

    const handleCancelarAgendamento = async (item) => {
        if (cancelandoId) return;
        setCancelandoId(item.id);
        setErroLista('');

        try {
            if (!item.isMock) {
                await cancelarTransacao(item.id);
            }
            setAgendamentos((prev) => prev.filter((a) => a.id !== item.id));
        } catch (err) {
            const msg = err?.message || 'Não foi possível cancelar o agendamento.';
            setErroLista(msg);
            if (Platform.OS !== 'web') {
                Alert.alert('Erro ao cancelar', msg);
            }
        } finally {
            setCancelandoId(null);
        }
    };

    const renderItem = ({ item }) => {
        const estaCancelando = cancelandoId === item.id;

        return (
            <View style={styles.cardAgendamento}>
                <View style={styles.cardTopo}>
                    <View style={styles.iconeCirculo}>
                        <Feather name="calendar" size={20} color="#00A88F" />
                    </View>
                    <View style={styles.infoPrincipal}>
                        <Text style={styles.destinatarioText}>{item.destinatario}</Text>
                        <Text style={styles.chaveText}>{item.chavePix}</Text>
                    </View>
                    <Text style={styles.valorText}>{formatarMoeda(item.valor)}</Text>
                </View>

                <View style={styles.cardRodape}>
                    <Text style={styles.dataText}>Agendado para {item.dataAgendada}</Text>

                    <TouchableOpacity
                        onPress={() => handleCancelarAgendamento(item)}
                        disabled={estaCancelando}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.cancelarText}>
                            {estaCancelando ? 'Cancelando...' : 'Cancelar'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Cabeçalho */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    activeOpacity={0.7}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color="#2D2D2D" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Pix Agendado</Text>
            </View>

            {/* Bloco direto na tela para agendar novo Pix */}
            <View style={styles.formCard}>
                <Text style={styles.formTitle}>Novo agendamento</Text>
                <Text style={styles.formSubtitle}>
                    Defina quando o Pix deve ser enviado para seguir para a transferência.
                </Text>

                <Text style={styles.inputLabel}>Data do envio (DD/MM/AAAA)</Text>
                <TextInput
                    style={[styles.input, erroData ? styles.inputErro : null]}
                    placeholder="Ex.: 15/12/2026"
                    placeholderTextColor="#9A9A9E"
                    keyboardType="numeric"
                    value={dataAgendamento}
                    onChangeText={(texto) => {
                        setDataAgendamento(formatarInputData(texto));
                        if (erroData) setErroData('');
                    }}
                    maxLength={10}
                />

                {erroData ? <Text style={styles.erroDataText}>{erroData}</Text> : null}

                <TouchableOpacity
                    style={styles.ctaButton}
                    onPress={handleConfirmarAgendamento}
                    activeOpacity={0.85}
                >
                    <Feather name="calendar" size={19} color="#FFFFFF" />
                    <Text style={styles.ctaButtonText}>Confirmar agendamento</Text>
                </TouchableOpacity>
            </View>

            {/* Subtítulo da seção */}
            <Text style={styles.sectionTitle}>Próximos agendamentos</Text>

            {erroLista ? <Text style={styles.erroListaText}>{erroLista}</Text> : null}

            {/* Lista, Carregamento ou Estado Vazio */}
            {carregando ? (
                <View style={styles.emptyBox}>
                    <ActivityIndicator size="small" color="#00A88F" />
                </View>
            ) : (
                <FlatList
                    data={agendamentos}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderItem}
                    contentContainerStyle={
                        agendamentos.length === 0 ? styles.emptyListContent : styles.listContent
                    }
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.emptyBox}>
                            <Text style={styles.emptyText}>Nenhum Pix agendado encontrado.</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
    },
    header: {
        paddingTop: 12,
        paddingBottom: 16,
    },
    backButton: {
        marginBottom: 14,
        alignSelf: 'flex-start',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#000000',
    },
    formCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#E6ECEA',
        padding: 16,
        marginBottom: 24,
    },
    formTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#000000',
        marginBottom: 4,
    },
    formSubtitle: {
        fontSize: 13,
        color: '#5A5A5E',
        lineHeight: 18,
        marginBottom: 14,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#000000',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#D0D5DD',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: '#000000',
        marginBottom: 8,
    },
    inputErro: {
        borderColor: '#D9534F',
    },
    erroDataText: {
        fontSize: 12,
        color: '#D9534F',
        fontWeight: '600',
        marginBottom: 12,
    },
    erroListaText: {
        fontSize: 12,
        color: '#D9534F',
        fontWeight: '600',
        marginBottom: 10,
    },
    ctaButton: {
        backgroundColor: '#00A88F',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginTop: 6,
    },
    ctaButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000000',
        marginBottom: 12,
    },
    listContent: {
        paddingBottom: 32,
        gap: 12,
    },
    emptyListContent: {
        flexGrow: 1,
        paddingBottom: 32,
    },
    cardAgendamento: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#EAEAEA',
        padding: 14,
    },
    cardTopo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    iconeCirculo: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#BCEBE3',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    infoPrincipal: {
        flex: 1,
    },
    destinatarioText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#000000',
    },
    chaveText: {
        fontSize: 13,
        color: '#666666',
        marginTop: 2,
    },
    valorText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#000000',
    },
    cardRodape: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#F2F2F2',
    },
    dataText: {
        fontSize: 13,
        color: '#555555',
        fontWeight: '500',
    },
    cancelarText: {
        fontSize: 13,
        color: '#D9534F',
        fontWeight: '700',
    },
    emptyBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 36,
    },
    emptyText: {
        fontSize: 14,
        color: '#8E8E93',
        textAlign: 'center',
    },
});