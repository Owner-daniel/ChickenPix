import React, { useCallback, useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
    listarNotificacoesEnviadas,
    atualizarCanalNotificacao,
} from '../src/services/notificacaoService';
import {
    obterChaveNotificacaoMaisRecente,
    salvarUltimaNotificacaoVista,
} from '../src/utils/notificacaoStorage';

const CANAIS = [
    { key: 'EMAIL', label: 'E-mail', icon: 'mail-outline' },
    { key: 'SMS', label: 'SMS', icon: 'chatbubble-ellipses-outline' },
    { key: 'NENHUM', label: 'Desativado', icon: 'notifications-off-outline' },
];

function formatarData(valor) {
    if (!valor) return '';
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return String(valor);
    return data.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatarStatus(status) {
    const normalizado = String(status || '').toUpperCase();
    if (normalizado === 'ENVIADA') return { texto: 'Enviada', cor: '#00A88F', bg: '#E6F7F4' };
    if (normalizado === 'FALHADA') return { texto: 'Falhada', cor: '#D9534F', bg: '#FDEDEC' };
    return { texto: 'Pendente', cor: '#B26A00', bg: '#FFF8E7' };
}

export default function Notificacoes() {
    const router = useRouter();
    const { numeroConta } = useLocalSearchParams();

    const [canalSelecionado, setCanalSelecionado] = useState('NENHUM');
    const [salvandoCanal, setSalvandoCanal] = useState(false);
    const [notificacoes, setNotificacoes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const carregarNotificacoes = useCallback(async () => {
        if (!numeroConta) {
            setCarregando(false);
            return;
        }

        try {
            const lista = await listarNotificacoesEnviadas(numeroConta);
            const listaSegura = Array.isArray(lista) ? lista : [];
            setNotificacoes(listaSegura);

            const chaveMaisRecente = obterChaveNotificacaoMaisRecente(listaSegura);
            if (chaveMaisRecente) {
                await salvarUltimaNotificacaoVista(numeroConta, chaveMaisRecente);
            }
        } catch (error) {
            console.error('Erro ao carregar notificações:', error);
        } finally {
            setCarregando(false);
        }
    }, [numeroConta]);

    useEffect(() => {
        carregarNotificacoes();
    }, [carregarNotificacoes]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await carregarNotificacoes();
        setRefreshing(false);
    };

    const handleSelecionarCanal = async (novoCanal) => {
        if (!numeroConta || salvandoCanal) return;

        const canalAnterior = canalSelecionado;
        setCanalSelecionado(novoCanal);
        setSalvandoCanal(true);

        try {
            await atualizarCanalNotificacao(numeroConta, novoCanal);
        } catch (error) {
            console.error('Erro ao atualizar canal:', error);
            setCanalSelecionado(canalAnterior);
        } finally {
            setSalvandoCanal(false);
        }
    };

    const renderItem = ({ item }) => {
        const statusInfo = formatarStatus(item.status);
        const canalTexto = item.canal || '';
        const destinoTexto = item.destino ? ` • ${item.destino}` : '';
        const dataTexto = formatarData(item.criadaEm || item.dataCriacao);

        return (
            <View style={styles.notifCard}>
                <View style={styles.notifIcone}>
                    <Ionicons name="notifications-outline" size={20} color="#555" />
                </View>

                <View style={styles.notifConteudo}>
                    <Text style={styles.notifMensagem}>{item.mensagem}</Text>
                    {(canalTexto || item.destino) && (
                        <Text style={styles.notifMeta}>
                            {canalTexto}
                            {destinoTexto}
                        </Text>
                    )}
                    {!!dataTexto && <Text style={styles.notifData}>{dataTexto}</Text>}
                </View>

                <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                    <Text style={[styles.statusTexto, { color: statusInfo.cor }]}>
                        {statusInfo.texto}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
                activeOpacity={0.7}
            >
                <Ionicons name="chevron-back" size={26} color="#111" />
            </TouchableOpacity>

            <Text style={styles.titulo}>Notificações</Text>

            <View style={styles.canalBox}>
                <Text style={styles.canalTitulo}>Canal de aviso de Pix</Text>
                <Text style={styles.canalSubtitulo}>
                    Escolha como deseja ser avisado quando um Pix for concluído.
                </Text>

                <View style={styles.canalGrid}>
                    {CANAIS.map((canal) => {
                        const ativo = canalSelecionado === canal.key;
                        return (
                            <TouchableOpacity
                                key={canal.key}
                                style={[styles.canalBotao, ativo && styles.canalBotaoAtivo]}
                                onPress={() => handleSelecionarCanal(canal.key)}
                                disabled={salvandoCanal}
                                activeOpacity={0.8}
                            >
                                <Ionicons
                                    name={canal.icon}
                                    size={18}
                                    color={ativo ? '#FFFFFF' : '#222'}
                                />
                                <Text style={[styles.canalTexto, ativo && styles.canalTextoAtivo]}>
                                    {canal.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            <Text style={styles.historicoTitulo}>Histórico de notificações</Text>

            {carregando ? (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color="#00A88F" />
                </View>
            ) : (
                <FlatList
                    data={notificacoes}
                    keyExtractor={(item, index) => String(item.id ?? `${item.transacaoId || 'notif'}-${index}`)}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listaContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            colors={['#00A88F']}
                            tintColor="#00A88F"
                        />
                    }
                    ListEmptyComponent={
                        <Text style={styles.vazioTexto}>
                            Nenhuma notificação registrada até o momento.
                        </Text>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        paddingTop: 16,
    },
    backButton: {
        paddingHorizontal: 16,
        paddingVertical: 6,
        alignSelf: 'flex-start',
    },
    titulo: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#111',
        paddingHorizontal: 20,
        marginTop: 4,
        marginBottom: 16,
    },
    canalBox: {
        backgroundColor: '#F5F7F8',
        marginHorizontal: 20,
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    canalTitulo: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 4,
    },
    canalSubtitulo: {
        fontSize: 13,
        color: '#666',
        marginBottom: 14,
        lineHeight: 18,
    },
    canalGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    canalBotao: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#DCE2E5',
    },
    canalBotaoAtivo: {
        backgroundColor: '#00A88F',
        borderColor: '#00A88F',
    },
    canalTexto: {
        fontSize: 14,
        fontWeight: '600',
        color: '#222',
    },
    canalTextoAtivo: {
        color: '#FFFFFF',
    },
    historicoTitulo: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111',
        paddingHorizontal: 20,
        marginBottom: 12,
    },
    listaContent: {
        paddingHorizontal: 20,
        paddingBottom: 32,
    },
    notifCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#EFEFEF',
    },
    notifIcone: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F2F4F5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        marginTop: 2,
    },
    notifConteudo: {
        flex: 1,
        paddingRight: 8,
    },
    notifMensagem: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
        marginBottom: 2,
    },
    notifMeta: {
        fontSize: 12,
        color: '#666',
        marginBottom: 2,
    },
    notifData: {
        fontSize: 12,
        color: '#888',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },
    statusTexto: {
        fontSize: 12,
        fontWeight: '600',
    },
    centerBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    vazioTexto: {
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        marginTop: 24,
    },
});