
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
import {
  criarPix,
  agendarPix,
  dataBrParaLocalDateTimeISO,
  concluirTransacao,
  cancelarTransacao,
} from '../src/services/pixService';
import { formatarChave, formatarNome } from '../src/utils/formatarChave';
import ModalAvisoPix, { identificarBloqueioPix } from '../src/components/modalAvisoPix';

function formatarInputData(texto) {
  const digitos = String(texto ?? '').replace(/\D/g, '').slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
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

export default function ConfirmarTransferencia() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const chaveDestino = params?.chave ? String(params.chave).trim() : '';
  const nome = params?.nome ? String(params.nome).trim() : chaveDestino;
  const origem = params?.origem ? String(params.origem).trim() : '';
  const valor = params?.valor ? String(params.valor) : 'R$ 0,01';
  const tipoChave = params?.tipo ? String(params.tipo) : '';
  const dataInicialParam = params?.dataAgendamento ? String(params.dataAgendamento).trim() : '';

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

  // Estados do agendamento / modal de data
  const [dataAgendadaConfirmada, setDataAgendadaConfirmada] = useState(dataInicialParam);
  const [modalDataVisible, setModalDataVisible] = useState(false);
  const [dataInput, setDataInput] = useState(dataInicialParam);
  const [erroData, setErroData] = useState('');

  // Estados do modal de senha e sucesso
  const [modalSenhaVisible, setModalSenhaVisible] = useState(false);
  const [senha, setSenha] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [criando, setCriando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [transacaoId, setTransacaoId] = useState(null);
  const [sucessoVisivel, setSucessoVisivel] = useState(false);
  const [avisoBloqueio, setAvisoBloqueio] = useState(null);

  const isAgendado = Boolean(dataAgendadaConfirmada);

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

  const abrirModalData = () => {
    setDataInput(dataAgendadaConfirmada || '');
    setErroData('');
    setModalDataVisible(true);
  };

  const cancelarAgendamentoModal = () => {
    setDataAgendadaConfirmada('');
    setDataInput('');
    setErroData('');
    setModalDataVisible(false);
  };

  const confirmarDataModal = () => {
    const validacao = validarDataFutura(dataInput);
    if (!validacao.valida) {
      setErroData(validacao.mensagem);
      return;
    }

    setDataAgendadaConfirmada(dataInput.trim());
    setErroData('');
    setModalDataVisible(false);
  };

  // Passo 1: valida dados básicos; no Pix imediato cria a transação; no agendado abre direto a senha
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

    if (isAgendado) {
      const dataIso = dataBrParaLocalDateTimeISO(dataAgendadaConfirmada);
      if (!dataIso) {
        Alert.alert('Data inválida', 'Não foi possível formatar a data de agendamento.');
        return;
      }
      setTransacaoId(null);
      setSenha('');
      setErroSenha('');
      setModalSenhaVisible(true);
      return;
    }

    setCriando(true);
    try {
      const resposta = await criarPix({ origem, chaveDestino, valor: valorNumerico });
      const idGerado = resposta?.transacaoId ?? resposta?.id ?? null;
      setTransacaoId(idGerado);
      setSenha('');
      setErroSenha('');
      setModalSenhaVisible(true);
    } catch (err) {
      const bloqueio = identificarBloqueioPix(err);
      if (bloqueio) {
        setAvisoBloqueio(bloqueio);
      } else {
        Alert.alert('Não foi possível iniciar o Pix', err?.message || 'Tente novamente.');
      }
    } finally {
      setCriando(false);
    }
  };

  // Passo 2a: Cancelar -> transação vira CANCELADA (quando houver id pendente)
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

  // Passo 2b: Confirmar -> envia agendamento com senha ou conclui transação imediata
  const confirmarEnvioComSenha = async () => {
    if (!senha.trim()) {
      setErroSenha('Digite sua senha para confirmar a transferência.');
      return;
    }

    setEnviando(true);
    try {
      if (isAgendado) {
        const dataIso = dataBrParaLocalDateTimeISO(dataAgendadaConfirmada);
        if (!dataIso) {
          setModalSenhaVisible(false);
          Alert.alert('Data inválida', 'Não foi possível formatar a data de agendamento.');
          return;
        }

        await agendarPix({
          origem,
          chaveDestino,
          valor: valorNumerico,
          senha: senha.trim(),
          dataAgendamento: dataIso,
        });
      } else if (transacaoId) {
        await concluirTransacao(transacaoId, senha.trim());
      }

      setModalSenhaVisible(false);
      setSenha('');
      setTransacaoId(null);
      setSucessoVisivel(true);
    } catch (err) {
      const mensagemErro = err?.message || '';
      const bloqueio = identificarBloqueioPix(err);
      if (bloqueio) {
        setModalSenhaVisible(false);
        setSenha('');
        try {
          if (transacaoId) await cancelarTransacao(transacaoId);
        } catch {}
        setTransacaoId(null);
        setAvisoBloqueio(bloqueio);
        return;
      }

      if (
          err?.status === 401 ||
          /senha incorreta|senha inv[aá]lida|n[aã]o autorizad/i.test(mensagemErro)
      ) {
        setErroSenha(mensagemErro || 'Senha incorreta.');
        setSenha('');
        return;
      }

      setModalSenhaVisible(false);
      setSenha('');
      try {
        if (transacaoId) await cancelarTransacao(transacaoId);
      } catch {}
      setTransacaoId(null);
      Alert.alert(
          'Não foi possível concluir',
          mensagemErro || 'Erro ao realizar transferência Pix.'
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

            <TouchableOpacity
                style={styles.rowOptionWithIcon}
                activeOpacity={0.7}
                onPress={abrirModalData}
            >
              <View>
                <Text style={styles.labelOption}>Quando</Text>
                <Text style={styles.valueOption}>
                  {isAgendado ? dataAgendadaConfirmada : 'Agora'}
                </Text>
              </View>
              <Feather name="calendar" size={22} color="#00A88F" />
            </TouchableOpacity>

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
              <Text style={styles.bottomSubtext}>
                {isAgendado ? `Agendado • ${dataAgendadaConfirmada}` : 'Valor total'}
              </Text>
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
                  <Text style={styles.btnEnviarTexto}>
                    {isAgendado ? 'Agendar' : 'Enviar'}
                  </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Modal de escolha/edição da data de agendamento */}
        <Modal
            visible={modalDataVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setModalDataVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Quando deseja enviar?</Text>
              <Text style={styles.modalSubtitle}>
                Informe uma data futura no formato DD/MM/AAAA para agendar este Pix.
              </Text>

              <TextInput
                  style={[styles.modalInput, erroData ? styles.inputErro : null]}
                  placeholder="Ex.: 15/12/2026"
                  placeholderTextColor="#999999"
                  keyboardType="numeric"
                  value={dataInput}
                  onChangeText={(texto) => {
                    setDataInput(formatarInputData(texto));
                    if (erroData) setErroData('');
                  }}
                  maxLength={10}
                  autoFocus
              />

              {!!erroData && <Text style={styles.erroSenha}>{erroData}</Text>}

              <View style={styles.modalDataFooter}>
                <View style={styles.modalActions}>
                  <TouchableOpacity
                      style={styles.btnCancelar}
                      onPress={cancelarAgendamentoModal}
                  >
                    <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.btnConfirmar} onPress={confirmarDataModal}>
                    <Text style={styles.btnConfirmarTexto}>Salvar data</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>

        {/* Aviso: chave suspensa / conta bloqueada */}
        <ModalAvisoPix
            visible={!!avisoBloqueio}
            titulo={avisoBloqueio?.titulo}
            mensagem={avisoBloqueio?.mensagem}
            onClose={() => setAvisoBloqueio(null)}
        />

        {/* Modal de confirmação por senha e tela de sucesso */}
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
                  <Text style={styles.sucessoTitulo}>
                    {isAgendado ? 'Pix agendado!' : 'Pix enviado!'}
                  </Text>
                  <Text style={styles.sucessoSub}>
                    {isAgendado
                        ? `${valor} para ${nomeExibido} em ${dataAgendadaConfirmada}`
                        : `${valor} para ${nomeExibido}`}
                  </Text>
                  <TouchableOpacity style={styles.btnOk} onPress={irParaHome} activeOpacity={0.85}>
                    <Text style={styles.btnOkTexto}>OK</Text>
                  </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.modalCard}>
                  <Text style={styles.modalTitle}>Confirme sua senha</Text>
                  <Text style={styles.modalSubtitle}>
                    {isAgendado
                        ? `Deseja agendar ${valor} para ${nomeExibido} em ${dataAgendadaConfirmada}?`
                        : `Deseja enviar ${valor} para ${nomeExibido}?`}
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
  inputErro: {
    borderColor: '#D32F2F',
  },
  modalDataFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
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