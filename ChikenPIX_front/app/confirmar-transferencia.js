import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { criarPix, concluirTransacao, cancelarTransacao } from '../src/services/pixService';
import { formatarChave, formatarNome } from '../src/utils/formatarChave';

export default function ConfirmarTransferencia() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const chaveDestino = params?.chave ? String(params.chave).trim() : '';
  const nome = params?.nome ? String(params.nome).trim() : chaveDestino;
  const origem = params?.origem ? String(params.origem).trim() : '';
  const valor = params?.valor ? String(params.valor) : 'R$ 0,01';
  const tipoChave = params?.tipo ? String(params.tipo) : '';

  const valorNumerico = (() => {
    if (params?.valorNumerico !== undefined) {
      const parsed = Number(params.valorNumerico);
      if (!Number.isNaN(parsed)) return parsed;
    }
    const apenasNumeros = String(valor).replace(/\D/g, '');
    return apenasNumeros ? Number(apenasNumeros) / 100 : 0;
  })();

  // Nome do titular (vem da consulta da chave) e chave formatada só para exibição
  const chaveExibida = formatarChave(chaveDestino, tipoChave);
  const nomeExibido = nome && nome !== chaveDestino ? formatarNome(nome) : chaveExibida;

  // CPF: aceita o já mascarado vindo do back (***.123.456-**) ou o completo
  const cpfParam = params?.cpf ? String(params.cpf) : '';
  const cpfBruto = (cpfParam || chaveDestino).replace(/\D/g, '');
  const cpfMascarado = cpfParam.includes('*')
      ? cpfParam
      : cpfBruto.length === 11
          ? `***.${cpfBruto.slice(3, 6)}.${cpfBruto.slice(6, 9)}-**`
          : '—';

  const [detalhesAbertos, setDetalhesAbertos] = useState(false);
  const [modalSenhaVisible, setModalSenhaVisible] = useState(false);
  const [senha, setSenha] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [criando, setCriando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [transacaoId, setTransacaoId] = useState(null);
  const [sucessoVisivel, setSucessoVisivel] = useState(false);

  // Evita o erro "GO_BACK was not handled" quando a tela é aberta sem histórico
  const voltar = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: '/valor-transferencia', params: { ...params } });
    }
  };

  const editarDestino = () => {
    router.push({ pathname: '/transferir', params: { origem } });
  };

  const irParaHome = () => {
    setSucessoVisivel(false);
    router.replace({ pathname: '/home', params: { numeroConta: origem } });
  };

  // Passo 1: cria a transação PENDENTE e abre o modal de senha
  const iniciarEnvio = async () => {
    if (!origem) {
      Alert.alert(
          'Conta de origem não informada',
          'Abra a tela inicial com uma conta ativa antes de realizar o Pix.'
      );
      return;
    }
    if (!chaveDestino) {
      Alert.alert('Chave Pix ausente', 'Volte e informe uma chave Pix válida para o destino.');
      return;
    }
    if (valorNumerico <= 0) {
      Alert.alert('Valor inválido', 'O valor da transferência deve ser maior que zero.');
      return;
    }

    setCriando(true);
    try {
      const t = await criarPix({ origem, chaveDestino, valor: valorNumerico });
      setTransacaoId(t.transacaoId);
      setSenha('');
      setErroSenha('');
      setModalSenhaVisible(true);
    } catch (err) {
      Alert.alert('Não foi possível iniciar o Pix', err?.message || 'Tente novamente.');
    } finally {
      setCriando(false);
    }
  };

  // Passo 2a: Cancelar -> transação vira CANCELADA
  const cancelarEnvio = async () => {
    if (enviando) return;
    setModalSenhaVisible(false);
    setSenha('');
    setErroSenha('');
    try {
      if (transacaoId) await cancelarTransacao(transacaoId);
    } catch (e) {
      console.warn('Falha ao cancelar transação pendente', e?.message);
    }
    setTransacaoId(null);
  };

  // Passo 2b: Confirmar -> valida a senha e a transação vira CONCLUIDA
  const confirmarEnvioComSenha = async () => {
    if (!senha.trim()) {
      setErroSenha('Digite sua senha para confirmar a transferência.');
      return;
    }

    setEnviando(true);
    try {
      await concluirTransacao(transacaoId, senha.trim());

      setModalSenhaVisible(false);
      setSenha('');
      setTransacaoId(null);

      setSucessoVisivel(true);
    } catch (err) {
      // Senha errada: o modal continua aberto e a transação segue pendente
      if (err?.status === 401 && /senha incorreta/i.test(err?.message || '')) {
        setErroSenha(err.message);
        setSenha('');
        return;
      }
      // Saldo, limite, conta bloqueada etc.: cancela a pendente e fecha o modal
      setModalSenhaVisible(false);
      setSenha('');
      try {
        await cancelarTransacao(transacaoId);
      } catch {}
      setTransacaoId(null);
      Alert.alert(
          'Não foi possível concluir',
          err?.message || 'Erro ao realizar transferência Pix.'
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.container}>
          <TouchableOpacity style={styles.backButton} onPress={voltar} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={28} color="#2D2D2D" />
          </TouchableOpacity>

          <Text style={styles.title}>Você vai enviar</Text>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <View style={styles.rowItem}>
              <Text style={styles.textoDestaque}>{valor}</Text>
              <TouchableOpacity onPress={voltar} activeOpacity={0.7}>
                <Feather name="edit-2" size={20} color="#00A88F" />
              </TouchableOpacity>
            </View>

            <View style={styles.rowItem}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={styles.textoDestaque}>{nomeExibido}</Text>
                {chaveDestino ? (
                    <Text style={styles.chaveSubtext}>Chave: {chaveExibida}</Text>
                ) : null}
              </View>
              <TouchableOpacity onPress={editarDestino} activeOpacity={0.7}>
                <Feather name="edit-2" size={20} color="#00A88F" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
                style={styles.rowOption}
                activeOpacity={0.7}
                onPress={() => setDetalhesAbertos((v) => !v)}
            >
              <Text style={styles.labelOption}>Detalhes</Text>
              <Feather
                  name={detalhesAbertos ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#666666"
              />
            </TouchableOpacity>

            {detalhesAbertos && (
                <View style={styles.detalheLinha}>
                  <Text style={styles.detalheRotulo}>CPF</Text>
                  <Text style={styles.detalheValor}>{cpfMascarado}</Text>
                </View>
            )}

            <View style={styles.rowOptionWithIcon}>
              <View>
                <Text style={styles.labelOption}>Quando</Text>
                <Text style={styles.valueOption}>Agora</Text>
              </View>
              <TouchableOpacity activeOpacity={0.7}>
                <Feather name="calendar" size={22} color="#00A88F" />
              </TouchableOpacity>
            </View>

            <View style={styles.rowOptionWithIcon}>
              <Text style={styles.labelOption}>Mensagem</Text>
              <TouchableOpacity activeOpacity={0.7}>
                <Ionicons name="add" size={26} color="#00A88F" />
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View style={styles.bottomBar}>
            <View>
              <Text style={styles.bottomValorText}>{valor}</Text>
              <Text style={styles.bottomSubtext}>Valor total</Text>
            </View>

            <TouchableOpacity
                style={[styles.btnEnviar, criando && { opacity: 0.7 }]}
                onPress={iniciarEnvio}
                disabled={criando}
                activeOpacity={0.85}
            >
              {criando ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                  <Text style={styles.btnEnviarTexto}>Enviar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <Modal
            visible={modalSenhaVisible || sucessoVisivel}
            transparent
            animationType="fade"
            onRequestClose={sucessoVisivel ? irParaHome : cancelarEnvio}
        >
          <View style={styles.modalBackdrop}>
            {sucessoVisivel ? (
                <View style={styles.sucessoCard}>
                  <View style={styles.sucessoIcone}>
                    <Ionicons name="checkmark" size={40} color="#00A88F" />
                  </View>
                  <Text style={styles.sucessoTitulo}>Pix enviado!</Text>
                  <Text style={styles.sucessoSub}>
                    {valor} para {nomeExibido}
                  </Text>
                  <TouchableOpacity style={styles.btnOk} onPress={irParaHome} activeOpacity={0.85}>
                    <Text style={styles.btnOkTexto}>OK</Text>
                  </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.modalCard}>
                  <Text style={styles.modalTitle}>Confirme sua senha</Text>
                  <Text style={styles.modalSubtitle}>
                    Deseja enviar {valor} para {nomeExibido}?
                  </Text>

                  <TextInput
                      style={styles.modalInput}
                      placeholder="Sua senha"
                      placeholderTextColor="#999999"
                      secureTextEntry
                      value={senha}
                      onChangeText={(t) => {
                        setSenha(t);
                        if (erroSenha) setErroSenha('');
                      }}
                      onSubmitEditing={confirmarEnvioComSenha}
                      editable={!enviando}
                      autoFocus
                  />

                  {!!erroSenha && <Text style={styles.erroSenha}>{erroSenha}</Text>}

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                        style={styles.btnCancelar}
                        onPress={cancelarEnvio}
                        disabled={enviando}
                    >
                      <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.btnConfirmar, enviando && { opacity: 0.7 }]}
                        onPress={confirmarEnvioComSenha}
                        disabled={enviando}
                    >
                      {enviando ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                          <Text style={styles.btnConfirmarTexto}>Confirmar</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
            )}
          </View>
        </Modal>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    width: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 24,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  textoDestaque: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00A88F',
  },
  chaveSubtext: {
    fontSize: 13,
    color: '#666666',
    marginTop: 4,
  },
  rowOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detalheLinha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detalheRotulo: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000000',
  },
  detalheValor: {
    fontSize: 14,
    color: '#757575',
  },
  rowOptionWithIcon: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  labelOption: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
  },
  valueOption: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  bottomValorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00A88F',
  },
  bottomSubtext: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  btnEnviar: {
    backgroundColor: '#00A88F',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 24,
    minWidth: 110,
    alignItems: 'center',
  },
  btnEnviarTexto: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#555555',
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#000000',
    marginBottom: 18,
  },
  sucessoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  sucessoIcone: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#BCEBE3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  sucessoTitulo: { fontSize: 22, fontWeight: 'bold', color: '#000000', marginBottom: 6 },
  sucessoSub: { fontSize: 14, color: '#555555', textAlign: 'center', marginBottom: 24 },
  btnOk: {
    alignSelf: 'stretch',
    backgroundColor: '#00A88F',
    paddingVertical: 12,
    borderRadius: 24,
    alignItems: 'center',
  },
  btnOkTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  erroSenha: {
    color: '#D32F2F',
    fontSize: 13,
    marginTop: -10,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  btnCancelar: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  btnCancelarTexto: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555555',
  },
  btnConfirmar: {
    backgroundColor: '#00A88F',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  btnConfirmarTexto: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});