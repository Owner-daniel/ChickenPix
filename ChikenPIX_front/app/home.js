import React, { useState, useCallback } from 'react';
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

import Header from '../src/components/Header';
import CardSaldo from '../src/components/CardSaldo';
import AcessoRapido from '../src/components/AcessoRapido';
import HistoricoTransferencia from '../src/components/HistoricoTransferencia';
import BotaoPix from '../src/components/BotaoPix';
import DadosBancariosModal from '../src/components/DadosBancariosModal';
import PerfilModal from '../src/components/PerfilModal';
import { buscarConta, buscarExtrato } from '../src/services/pixService';
import { listarNotificacoesEnviadas } from '../src/services/notificacaoService';
import {
    obterChaveNotificacaoMaisRecente,
    obterUltimaNotificacaoVista,
} from '../src/utils/notificacaoStorage';
import { useSessao } from '../src/context/SessaoContext';

function formatarSaldo(valor) {
    const num = Number(valor ?? 0);
    return num.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    });
}

function obterPrimeiroNome(nomeCompleto) {
    if (!nomeCompleto || typeof nomeCompleto !== 'string') {
        return 'Conta';
    }
    const partes = nomeCompleto.trim().split(/\s+/);
    return partes[0] || 'Conta';
}

export default function Home() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { sessao } = useSessao();

    const numeroContaAtiva =
        (params?.numeroConta ? String(params.numeroConta) : '') ||
        String(sessao?.conta?.numeroConta || sessao?.numeroConta || '');

    const [dadosBancariosVisible, setDadosBancariosVisible] = useState(false);
    const [perfilVisible, setPerfilVisible] = useState(false);
    const [conta, setConta] = useState(null);
    const [transacoes, setTransacoes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [erroConta, setErroConta] = useState(null);
    const [erroTransacoes, setErroTransacoes] = useState(null);
    const [temNovaNotificacao, setTemNovaNotificacao] = useState(false);

    const nomeCompletoUsuario =
        sessao?.nome ||
        sessao?.usuario?.nome ||
        conta?.usuario?.nome ||
        conta?.nomeTitular ||
        'Conta';

    const primeiroNomeUsuario = obterPrimeiroNome(nomeCompletoUsuario);
    const saldoFormatado = conta ? formatarSaldo(conta.saldo) : 'R$ 0,00';
    const numeroContaParaRota = conta?.numeroConta || numeroContaAtiva;

    const verificarNovasNotificacoes = useCallback(async (contaAlvo) => {
        if (!contaAlvo) {
            setTemNovaNotificacao(false);
            return;
        }

        try {
            const lista = await listarNotificacoesEnviadas(contaAlvo);
            const chaveMaisRecente = obterChaveNotificacaoMaisRecente(lista);

            if (!chaveMaisRecente) {
                setTemNovaNotificacao(false);
                return;
            }

            const ultimaVista = await obterUltimaNotificacaoVista(contaAlvo);
            setTemNovaNotificacao(chaveMaisRecente !== ultimaVista);
        } catch (_) {
            // Não bloqueia a home se o serviço de notificações falhar
        }
    }, []);

    const carregarDados = useCallback(async () => {
        if (!numeroContaAtiva) {
            setConta(null);
            setTransacoes([]);
            setTemNovaNotificacao(false);
            return;
        }

        setLoading(true);
        setErroConta(null);
        setErroTransacoes(null);

        let contaAtualizada = null;

        try {
            const dadosConta = await buscarConta(numeroContaAtiva);
            contaAtualizada = dadosConta;
            setConta(dadosConta);
        } catch (err) {
            setErroConta(err.message || 'Não foi possível carregar a conta.');
        }

        try {
            const lista = await buscarExtrato(numeroContaAtiva);
            setTransacoes(Array.isArray(lista) ? lista : []);
        } catch (err) {
            setErroTransacoes(err.message || 'Não foi possível carregar o histórico.');
        }

        const contaParaNotif = contaAtualizada?.numeroConta || numeroContaAtiva;
        await verificarNovasNotificacoes(contaParaNotif);

        setLoading(false);
    }, [numeroContaAtiva, verificarNovasNotificacoes]);

    useFocusEffect(
        useCallback(() => {
            carregarDados();
        }, [carregarDados])
    );

    const handleAbrirNotificacoes = () => {
        if (!numeroContaParaRota) return;
        setTemNovaNotificacao(false);
        router.push({
            pathname: '/notificacoes',
            params: { numeroConta: numeroContaParaRota },
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#00A88F" />

            {/* Conteúdo com scroll para evitar cortes em telas menores */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={loading}
                        onRefresh={carregarDados}
                        colors={['#00A88F']}
                        tintColor="#00A88F"
                    />
                }
            >
                <Header
                    nome={primeiroNomeUsuario}
                    onPressPerfil={() => setDadosBancariosVisible(true)}
                    onPressMenu={() => setPerfilVisible(true)}
                    onPressNotificacoes={handleAbrirNotificacoes}
                    temNovaNotificacao={temNovaNotificacao}
                />

                {erroConta && (
                    <View style={styles.avisoBox}>
                        <Text style={styles.avisoTexto}>{erroConta}</Text>
                    </View>
                )}

                <CardSaldo
                    saldo={saldoFormatado}
                    onPress={carregarDados}
                />

                <AcessoRapido
                    onPix={() =>
                        router.push({
                            pathname: '/opcoes-pix',
                            params: { origem: numeroContaParaRota },
                        })
                    }
                    onExtrato={() =>
                        router.push({
                            pathname: '/extrato',
                            params: { numeroConta: numeroContaParaRota },
                        })
                    }
                    onChaves={() =>
                        router.push({
                            pathname: '/chave',
                            params: { numConta: numeroContaParaRota },
                        })
                    }
                />

                <TouchableOpacity
                    style={styles.linkExtrato}
                    onPress={() =>
                        router.push({
                            pathname: '/extrato',
                            params: { numeroConta: numeroContaParaRota },
                        })
                    }
                    activeOpacity={0.7}
                >
                    <Text style={styles.linkExtratoTexto}>Ver extrato completo  ›</Text>
                </TouchableOpacity>

                <HistoricoTransferencia
                    transacoes={transacoes}
                    numeroConta={numeroContaParaRota}
                    loading={loading}
                    error={erroTransacoes}
                />
            </ScrollView>

            {/* Botão Pix flutuante no fundo */}
            <BotaoPix />

            {/* Modal de Dados da Conta acionado ao clicar no ícone de perfil */}
            <DadosBancariosModal
                visible={dadosBancariosVisible}
                onClose={() => setDadosBancariosVisible(false)}
                usuario={{
                    nome:
                        sessao?.nome ||
                        sessao?.usuario?.nome ||
                        conta?.usuario?.nome ||
                        conta?.nomeTitular ||
                        '',
                    agencia:
                        conta?.numeroAgencia ||
                        sessao?.conta?.numeroAgencia ||
                        '',
                    conta:
                        conta?.numeroConta ||
                        sessao?.conta?.numeroConta ||
                        numeroContaParaRota ||
                        '',
                    instituicao:
                        conta?.nomeBanco ||
                        sessao?.conta?.nomeBanco ||
                        '',
                }}
            />

            {/* Modal de Menu acionado ao clicar no ícone de menu */}
            <PerfilModal
                visible={perfilVisible}
                onClose={() => setPerfilVisible(false)}
                usuario={{
                    nome:
                        sessao?.nome ||
                        sessao?.usuario?.nome ||
                        conta?.usuario?.nome ||
                        conta?.nomeTitular ||
                        '',
                    documento:
                        sessao?.cpf ||
                        sessao?.cnpj ||
                        sessao?.usuario?.cpf ||
                        sessao?.usuario?.cnpj ||
                        '',
                    email: sessao?.email || sessao?.usuario?.email || '',
                    telefone: sessao?.telefone || sessao?.usuario?.telefone || '',
                    agencia:
                        conta?.numeroAgencia ||
                        sessao?.conta?.numeroAgencia ||
                        '',
                    conta:
                        conta?.numeroConta ||
                        sessao?.conta?.numeroConta ||
                        numeroContaParaRota ||
                        '',
                    instituicao:
                        conta?.nomeBanco ||
                        sessao?.conta?.nomeBanco ||
                        '',
                }}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollContent: {
        paddingBottom: 90, // Espaço extra para o BotaoPix não cobrir o conteúdo final
    },
    avisoBox: {
        marginHorizontal: 20,
        marginTop: 12,
        padding: 10,
        borderRadius: 8,
        backgroundColor: '#BCEBE3',
    },
    avisoTexto: {
        color: '#000000',
        fontSize: 13,
        fontWeight: '600',
    },
    linkExtrato: {
        marginHorizontal: 20,
        marginTop: 4,
        paddingVertical: 12,
        alignItems: 'center',
    },
    linkExtratoTexto: {
        color: '#00A88F',
        fontSize: 15,
        fontWeight: '700',
    },
});