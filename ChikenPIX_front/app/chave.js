import { useState, useCallback, useMemo } from 'react';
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
  TouchableWithoutFeedback,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';

import {
  listarChaves,
  cadastrarChave,
  removerChave,
  suspenderChave,
  reativarChave,
} from '../src/services/pixService';
import { formatarChave, mascararEntrada } from '../src/utils/formatarChave';

// Valores aceitos pelo switch do ChavePixController (minúsculas)
const TIPOS_CADASTRO = [
  { valor: 'cpf', label: 'CPF' },
  { valor: 'cnpj', label: 'CNPJ' },
  { valor: 'email', label: 'E-mail' },
  { valor: 'telefone', label: 'Telefone' },
  { valor: 'aleatoria', label: 'Aleatória' },
];

const PLACEHOLDERS = {
  cpf: '000.000.000-00',
  cnpj: '00.000.000/0000-00',
  email: 'seu@email.com',
  telefone: '(00) 00000-0000',
};

// tamanho máximo do campo já com máscara
const MAX_LEN = { cpf: 14, cnpj: 18, telefone: 15 };

const ROTULOS_TIPO = {
  CPF: 'CPF',
  CNPJ: 'CNPJ',
  EMAIL: 'E-mail',
  TELEFONE: 'Telefone',
  ALEATORIA: 'Chave aleatória',
};

const ICONES_TIPO = {
  EMAIL: 'mail',
  TELEFONE: 'phone',
};

// Textos e cores do modal de confirmação, por ação
const ACOES = {
  excluir: {
    titulo: 'Excluir',
    verbo: 'excluir',
    botao: 'Excluir',
    cor: '#D9383A',
    aviso: ' Essa ação não pode ser desfeita.',
  },
  suspender: {
    titulo: 'Suspender',
    verbo: 'suspender',
    botao: 'Suspender',
    cor: '#E69100',
    aviso: ' Enquanto estiver suspensa, ela não poderá receber Pix. Você pode reativá-la depois.',
  },
  reativar: {
    titulo: 'Reativar',
    verbo: 'reativar',
    botao: 'Reativar',
    cor: '#00A88F',
    aviso: ' Ela voltará a poder receber Pix.',
  },
};

// ChavePixResponse: { id, tipo (enum, ex: "CPF"), chave, status ("ATIVA" | "SUSPENSA") }
function normalizarChave(item) {
  const tipo = String(item.tipo ?? '').toUpperCase();
  const valor = String(item.chave ?? '');
  const status = String(item.status ?? 'ATIVA').toUpperCase();
  return {
    id: String(item.id ?? `${tipo}-${valor}`),
    tipo,
    rotulo: ROTULOS_TIPO[tipo] ?? tipo,
    valor,
    exibicao: formatarChave(valor, tipo),
    suspensa: status === 'SUSPENSA',
    icone: ICONES_TIPO[tipo] ?? 'key',
  };
}

function validarChave(tipo, valor) {
  if (tipo === 'aleatoria') return null;
  if (!valor) return 'Informe o valor da chave.';
  const digitos = valor.replace(/\D/g, '');
  if (tipo === 'cpf' && digitos.length !== 11) return 'O CPF deve ter 11 dígitos.';
  if (tipo === 'cnpj' && digitos.length !== 14) return 'O CNPJ deve ter 14 dígitos.';
  if (tipo === 'telefone' && (digitos.length < 10 || digitos.length > 11)) {
    return 'Informe o telefone com DDD (10 ou 11 dígitos).';
  }
  if (tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
    return 'Informe um e-mail válido.';
  }
  return null;
}

// O back normaliza, mas enviamos já limpo: só dígitos (cpf/cnpj/telefone) ou e-mail minúsculo
function valorParaEnvio(tipo, valor) {
  if (tipo === 'aleatoria') return '';
  if (tipo === 'email') return valor.trim().toLowerCase();
  return valor.replace(/\D/g, '');
}

export default function Chave() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const numConta = params?.numConta ? String(params.numConta) : '';

  const [chaves, setChaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [tipoSelecionado, setTipoSelecionado] = useState('cpf');
  const [novaChave, setNovaChave] = useState('');
  const [salvando, setSalvando] = useState(false);

  // { tipo: 'excluir' | 'suspender' | 'reativar', chave }
  const [acao, setAcao] = useState(null);
  const [processandoId, setProcessandoId] = useState(null);

  // tipos que a conta já tem (o back permite uma chave por tipo)
  const tiposCadastrados = useMemo(
      () => new Set(chaves.map((c) => c.tipo.toLowerCase())),
      [chaves]
  );

  const fecharTela = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: '/home', params: { numeroConta: numConta } });
    }
  };

  const carregarChaves = useCallback(async () => {
    if (!numConta) {
      setChaves([]);
      return;
    }

    setLoading(true);
    setErro(null);

    try {
      const lista = await listarChaves(numConta);
      setChaves(Array.isArray(lista) ? lista.map(normalizarChave) : []);
    } catch (err) {
      setErro(err.message || 'Não foi possível carregar as chaves.');
    } finally {
      setLoading(false);
    }
  }, [numConta]);

  useFocusEffect(
      useCallback(() => {
        carregarChaves();
      }, [carregarChaves])
  );

  const abrirModal = () => {
    const livre = TIPOS_CADASTRO.find((t) => !tiposCadastrados.has(t.valor));
    if (!livre) {
      Alert.alert('Atenção', 'Você já cadastrou todos os tipos de chave disponíveis.');
      return;
    }
    setNovaChave('');
    setTipoSelecionado(livre.valor);
    setModalVisible(true);
  };

  const selecionarTipo = (valor) => {
    setTipoSelecionado(valor);
    setNovaChave('');
  };

  const handleSalvarChave = async () => {
    if (!numConta) {
      Alert.alert('Erro', 'Conta não identificada. Volte à tela inicial e abra as chaves novamente.');
      return;
    }
    if (tiposCadastrados.has(tipoSelecionado)) {
      Alert.alert('Atenção', 'Você já possui uma chave desse tipo.');
      return;
    }

    const valor = novaChave.trim();
    const erroValidacao = validarChave(tipoSelecionado, valor);
    if (erroValidacao) {
      Alert.alert('Atenção', erroValidacao);
      return;
    }

    setSalvando(true);
    try {
      await cadastrarChave({
        numConta,
        tipo: tipoSelecionado,
        chave: valorParaEnvio(tipoSelecionado, valor),
      });
      setModalVisible(false);
      await carregarChaves();
    } catch (err) {
      Alert.alert('Erro', err.message || 'Não foi possível registrar a chave.');
    } finally {
      setSalvando(false);
    }
  };

  const abrirAcao = (tipo, chave) => {
    if (!numConta) {
      Alert.alert('Erro', 'Conta não identificada. Volte à tela inicial e abra as chaves novamente.');
      return;
    }
    setAcao({ tipo, chave });
  };

  const fecharAcao = () => {
    if (processandoId) return;
    setAcao(null);
  };

  const confirmarAcao = async () => {
    if (!acao || !numConta) return;

    const { tipo, chave } = acao;
    setProcessandoId(chave.id);
    try {
      if (tipo === 'excluir') {
        await removerChave({ numConta, tipo: chave.tipo });
      } else if (tipo === 'suspender') {
        await suspenderChave({ numConta, tipo: chave.tipo });
      } else {
        await reativarChave({ numConta, tipo: chave.tipo });
      }
      setAcao(null);
      await carregarChaves();
    } catch (err) {
      Alert.alert('Erro', err.message || `Não foi possível ${ACOES[tipo].verbo} a chave.`);
    } finally {
      setProcessandoId(null);
    }
  };

  const cfgAcao = acao ? ACOES[acao.tipo] : null;
  const aleatoria = tipoSelecionado === 'aleatoria';

  return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.container}>
          <TouchableOpacity style={styles.backButton} onPress={fecharTela} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={28} color="#2D2D2D" />
          </TouchableOpacity>

          <Text style={styles.title}>Minhas chaves</Text>

          <TouchableOpacity style={styles.registrarRow} onPress={abrirModal} activeOpacity={0.7}>
            <Text style={styles.registrarTexto}>Registrar chave</Text>
            <Ionicons name="add" size={26} color="#00A88F" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Chaves cadastradas</Text>

          {erro && (
              <View style={styles.avisoBox}>
                <Text style={styles.avisoTexto}>{erro}</Text>
              </View>
          )}

          <ScrollView
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                    refreshing={loading}
                    onRefresh={carregarChaves}
                    colors={['#00A88F']}
                    tintColor="#00A88F"
                />
              }
          >
            {!loading && chaves.length === 0 && !erro && (
                <Text style={styles.vazio}>Nenhuma chave cadastrada.</Text>
            )}

            {chaves.map((item) => {
              const ocupado = processandoId === item.id;
              return (
                  <View key={item.id} style={styles.chaveItem}>
                    <View style={styles.iconContainer}>
                      <Feather name={item.icone} size={22} color={item.suspensa ? '#9E9E9E' : '#000000'} />
                    </View>

                    <View style={styles.infoContainer}>
                      <View style={styles.tipoLinha}>
                        <Text style={[styles.tipoTexto, item.suspensa && styles.textoSuspenso]}>
                          {item.rotulo}
                        </Text>
                        {item.suspensa && (
                            <View style={styles.badgeSuspensa}>
                              <Text style={styles.badgeSuspensaTexto}>Suspensa</Text>
                            </View>
                        )}
                      </View>
                      <Text
                          style={[styles.valorTexto, item.suspensa && styles.textoSuspenso]}
                          numberOfLines={1}
                          ellipsizeMode="middle"
                      >
                        {item.exibicao}
                      </Text>
                    </View>

                    {ocupado ? (
                        <View style={styles.menuButton}>
                          <ActivityIndicator size="small" color="#00A88F" />
                        </View>
                    ) : (
                        <>
                          <TouchableOpacity
                              style={styles.menuButton}
                              onPress={() => abrirAcao(item.suspensa ? 'reativar' : 'suspender', item)}
                              disabled={Boolean(processandoId)}
                              activeOpacity={0.7}
                              accessibilityLabel={item.suspensa ? 'Reativar chave' : 'Suspender chave'}
                          >
                            <Ionicons
                                name={item.suspensa ? 'play-circle-outline' : 'pause-circle-outline'}
                                size={22}
                                color={item.suspensa ? '#00A88F' : '#E69100'}
                            />
                          </TouchableOpacity>

                          <TouchableOpacity
                              style={styles.menuButton}
                              onPress={() => abrirAcao('excluir', item)}
                              disabled={Boolean(processandoId)}
                              activeOpacity={0.7}
                              accessibilityLabel="Excluir chave"
                          >
                            <Ionicons name="trash-outline" size={20} color="#000000" />
                          </TouchableOpacity>
                        </>
                    )}
                  </View>
              );
            })}
          </ScrollView>
        </View>

        {/* Modal de confirmação (excluir / suspender / reativar) */}
        <Modal
            animationType="fade"
            transparent
            visible={Boolean(acao)}
            onRequestClose={fecharAcao}
        >
          <TouchableWithoutFeedback onPress={fecharAcao}>
            <View style={styles.confirmOverlay}>
              <TouchableWithoutFeedback>
                <View style={styles.confirmCard}>
                  <Text style={styles.confirmTitle}>
                    {cfgAcao?.titulo} {acao?.chave?.rotulo ?? 'chave'}
                  </Text>
                  <Text style={styles.confirmMessage}>
                    Deseja realmente {cfgAcao?.verbo} a chave{' '}
                    <Text style={styles.confirmDestaque}>{acao?.chave?.exibicao}</Text>?
                    {cfgAcao?.aviso}
                  </Text>

                  <View style={styles.confirmActions}>
                    <TouchableOpacity
                        style={styles.btnCancelar}
                        onPress={fecharAcao}
                        disabled={Boolean(processandoId)}
                        activeOpacity={0.7}
                    >
                      <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                          styles.btnConfirmarAcao,
                          { backgroundColor: cfgAcao?.cor ?? '#D9383A' },
                          processandoId && styles.btnDesabilitado,
                        ]}
                        onPress={confirmarAcao}
                        disabled={Boolean(processandoId)}
                        activeOpacity={0.8}
                    >
                      {processandoId ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                          <Text style={styles.btnConfirmarAcaoTexto}>{cfgAcao?.botao}</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        {/* Modal de cadastro de chave */}
        <Modal
            animationType="slide"
            transparent
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
          <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback>
                <View style={styles.modalContent}>
                  <TouchableOpacity
                      style={styles.modalBackButton}
                      onPress={() => setModalVisible(false)}
                      activeOpacity={0.7}
                  >
                    <Ionicons name="chevron-back" size={26} color="#2D2D2D" />
                  </TouchableOpacity>

                  <Text style={styles.modalTitle}>Registrar chave</Text>

                  <Text style={styles.modalSubTitle}>Escolha o tipo da chave</Text>
                  <View style={styles.tiposRow}>
                    {TIPOS_CADASTRO.map((t) => {
                      const ativo = tipoSelecionado === t.valor;
                      const jaTem = tiposCadastrados.has(t.valor);
                      return (
                          <TouchableOpacity
                              key={t.valor}
                              style={[
                                styles.tipoChip,
                                ativo && styles.tipoChipAtivo,
                                jaTem && styles.tipoChipDesabilitado,
                              ]}
                              onPress={() => selecionarTipo(t.valor)}
                              disabled={jaTem || salvando}
                              activeOpacity={0.7}
                          >
                            <Text style={[styles.tipoChipTexto, ativo && styles.tipoChipTextoAtivo]}>
                              {t.label}
                            </Text>
                          </TouchableOpacity>
                      );
                    })}
                  </View>

                  {aleatoria ? (
                      <Text style={styles.textoAleatoria}>
                        Vamos gerar automaticamente uma chave única para você. Não é preciso digitar nada.
                      </Text>
                  ) : (
                      <>
                        <Text style={styles.modalSubTitle}>Insira o dado para registrar a chave</Text>
                        <TextInput
                            style={styles.input}
                            placeholder={PLACEHOLDERS[tipoSelecionado] ?? 'Digite a chave'}
                            placeholderTextColor="#B0B0B0"
                            value={novaChave}
                            onChangeText={(texto) => setNovaChave(mascararEntrada(tipoSelecionado, texto))}
                            maxLength={MAX_LEN[tipoSelecionado]}
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType={
                              tipoSelecionado === 'email'
                                  ? 'email-address'
                                  : 'numeric'
                            }
                            editable={!salvando}
                        />
                      </>
                  )}

                  <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={[styles.btnRegistrar, salvando && styles.btnDesabilitado]}
                        onPress={handleSalvarChave}
                        disabled={salvando}
                        activeOpacity={0.8}
                    >
                      {salvando ? (
                          <ActivityIndicator color="#FFFFFF" />
                      ) : (
                          <Text style={styles.btnRegistrarTexto}>
                            {aleatoria ? 'Gerar chave' : 'Registrar'}
                          </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, paddingHorizontal: 20, backgroundColor: '#FFFFFF' },
  backButton: { paddingVertical: 12, width: 40 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#000000', marginTop: 8, marginBottom: 28 },
  registrarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  registrarTexto: { fontSize: 16, fontWeight: 'bold', color: '#00A88F' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginTop: 16, marginBottom: 24 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#8E8E93', marginBottom: 16 },
  avisoBox: { marginTop: 4, marginBottom: 12, padding: 10, borderRadius: 8, backgroundColor: '#BCEBE3' },
  avisoTexto: { color: '#000000', fontSize: 13, fontWeight: '600' },
  vazio: { textAlign: 'center', color: '#8E8E93', fontSize: 14, marginTop: 24 },
  chaveItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  iconContainer: { width: 32, alignItems: 'flex-start', justifyContent: 'center' },
  infoContainer: { flex: 1, marginRight: 4 },
  tipoLinha: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  tipoTexto: { fontSize: 16, fontWeight: 'bold', color: '#000000' },
  valorTexto: { fontSize: 14, color: '#8E8E93' },
  textoSuspenso: { color: '#9E9E9E' },
  badgeSuspensa: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#FFF1D6',
  },
  badgeSuspensaTexto: { fontSize: 11, fontWeight: '700', color: '#B26A00' },
  menuButton: { padding: 8, minWidth: 36, alignItems: 'center' },

  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
  },
  confirmTitle: { fontSize: 18, fontWeight: 'bold', color: '#000000', marginBottom: 10 },
  confirmMessage: { fontSize: 14, lineHeight: 20, color: '#555555', marginBottom: 24 },
  confirmDestaque: { fontWeight: '700', color: '#000000' },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  btnCancelar: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  btnCancelarTexto: { fontSize: 14, fontWeight: '600', color: '#2D2D2D' },
  btnConfirmarAcao: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    minWidth: 96,
    alignItems: 'center',
  },
  btnConfirmarAcaoTexto: { fontSize: 14, fontWeight: 'bold', color: '#FFFFFF' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.4)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    minHeight: '65%',
  },
  modalBackButton: { width: 40, height: 40, justifyContent: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 24, fontWeight: 'bold', color: '#000000', marginBottom: 32 },
  modalSubTitle: { fontSize: 14, fontWeight: '600', color: '#000000', marginBottom: 12 },
  tiposRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 28 },
  tipoChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  tipoChipAtivo: { backgroundColor: '#00A88F', borderColor: '#00A88F' },
  tipoChipDesabilitado: { opacity: 0.35 },
  tipoChipTexto: { fontSize: 14, color: '#000000', fontWeight: '600' },
  tipoChipTextoAtivo: { color: '#FFFFFF' },
  textoAleatoria: { fontSize: 14, lineHeight: 20, color: '#555555', marginBottom: 28 },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    fontSize: 16,
    paddingVertical: 8,
    color: '#000000',
    marginBottom: 28,
  },
  buttonContainer: { alignItems: 'flex-end' },
  btnRegistrar: {
    backgroundColor: '#00A88F',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    minWidth: 120,
    alignItems: 'center',
  },
  btnDesabilitado: { opacity: 0.6 },
  btnRegistrarTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
});
