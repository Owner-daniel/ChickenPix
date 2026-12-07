import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { consultarChave } from '../src/services/chaveService';
import ModalAvisoPix, { identificarBloqueioPix } from '../src/components/modalAvisoPix';

// TODO: substituir pelos dados que virão da integração de contatos
const CONTATOS_MOCK = [
  { id: '1', nome: 'Rainam Maia Santos Souza', chave: '12367667600', cpf: '12367667600' },
  { id: '2', nome: 'David Oliveira', chave: 'david@email.com', cpf: '' },
  { id: '3', nome: 'Diano Lima', chave: '85999990000', cpf: '' },
  { id: '4', nome: 'Rayn Gosling', chave: '55566677788', cpf: '55566677788' },
];
const RECENTES_MOCK = CONTATOS_MOCK.slice(0, 3);

const iniciais = (nome = '') =>
    nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('');

export default function Transferir() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const origem = params?.origem ? String(params.origem).trim() : '';

  const [chaveDestino, setChaveDestino] = useState('');
  const [consultando, setConsultando] = useState(false);
  const [avisoBloqueio, setAvisoBloqueio] = useState(null);

  const fecharTela = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: '/home', params: { numeroConta: origem } });
    }
  };

  const irParaValor = ({ nome, chave, cpf, tipo }) => {
    router.push({
      pathname: '/valor-transferencia',
      params: {
        ...params,
        origem,
        nome,
        chave,
        cpf: cpf || '',
        tipo: tipo || '',
      },
    });
  };

  const avancarComChave = async () => {
    const chaveLimpa = chaveDestino.trim();
    if (!chaveLimpa) {
      Alert.alert('Chave obrigatória', 'Informe a chave Pix de quem vai receber.');
      return;
    }
    if (consultando) return;

    setConsultando(true);
    try {
      // busca o titular da chave (nome, cpf mascarado e tipo) no back
      const dest = await consultarChave(chaveLimpa);
      irParaValor({ nome: dest.nome, chave: chaveLimpa, cpf: dest.cpf, tipo: dest.tipo });
    } catch (err) {
      const bloqueio = identificarBloqueioPix(err);
      if (bloqueio) {
        setAvisoBloqueio(bloqueio);
      } else {
        Alert.alert('Chave não encontrada', err?.message || 'Confira a chave e tente novamente.');
      }
    } finally {
      setConsultando(false);
    }
  };

  return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <ModalAvisoPix
            visible={!!avisoBloqueio}
            titulo={avisoBloqueio?.titulo}
            mensagem={avisoBloqueio?.mensagem}
            onClose={() => setAvisoBloqueio(null)}
        />

        <ScrollView
            style={styles.container}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
        >
          <TouchableOpacity style={styles.closeButton} onPress={fecharTela} activeOpacity={0.7}>
            <Ionicons name="close" size={28} color="#2D2D2D" />
          </TouchableOpacity>

          <Text style={styles.title}>Para quem você quer transferir?</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Insira o dado de quem vai receber</Text>
            <TextInput
                style={styles.input}
                placeholder="Telefone, CPF/CNPJ ou chave Pix"
                placeholderTextColor="#A0A0A0"
                value={chaveDestino}
                onChangeText={setChaveDestino}
                onSubmitEditing={avancarComChave}
                returnKeyType="next"
                autoCapitalize="none"
                autoCorrect={false}
            />
          </View>

          <TouchableOpacity
              style={[styles.btnContinuar, consultando && { opacity: 0.7 }]}
              onPress={avancarComChave}
              disabled={consultando}
              activeOpacity={0.85}
          >
            <Text style={styles.btnContinuarTexto}>{consultando ? 'Consultando...' : 'Continuar'}</Text>
          </TouchableOpacity>

          <Text style={styles.subtitulo}>Você pagou recentemente</Text>
          <View style={styles.recentes}>
            {RECENTES_MOCK.map((c) => (
                <TouchableOpacity
                    key={c.id}
                    style={styles.recente}
                    onPress={() => irParaValor(c)}
                    activeOpacity={0.8}
                >
                  <View style={styles.circuloGrande}>
                    <Ionicons name="person-outline" size={34} color="#000000" />
                  </View>
                  <Text style={styles.recenteNome} numberOfLines={1}>
                    {c.nome.split(' ')[0]}
                  </Text>
                </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.subtitulo}>Todos os seus contatos</Text>
          {CONTATOS_MOCK.map((c) => (
              <TouchableOpacity
                  key={c.id}
                  style={styles.contato}
                  onPress={() => irParaValor(c)}
                  activeOpacity={0.7}
              >
                <View style={styles.circuloPequeno}>
                  <Text style={styles.iniciais}>{iniciais(c.nome)}</Text>
                </View>
                <Text style={styles.contatoNome} numberOfLines={1}>{c.nome}</Text>
              </TouchableOpacity>
          ))}
        </ScrollView>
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
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
  },
  closeButton: {
    paddingTop: 12,
    paddingBottom: 12,
    width: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 24,
    lineHeight: 30,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D2D2D',
    marginBottom: 8,
  },
  input: {
    fontSize: 15,
    color: '#000000',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingVertical: 8,
  },
  btnContinuar: {
    backgroundColor: '#00A88F',
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    marginTop: 8,
  },
  btnContinuarTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  subtitulo: {
    fontSize: 14,
    color: '#000000',
    marginTop: 28,
    marginBottom: 16,
  },
  recentes: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  recente: {
    alignItems: 'center',
    width: 100,
  },
  circuloGrande: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#BCEBE3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  recenteNome: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000000',
  },
  contato: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  circuloPequeno: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#BCEBE3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iniciais: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000000',
  },
  contatoNome: {
    flex: 1,
    marginLeft: 16,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
  },
});