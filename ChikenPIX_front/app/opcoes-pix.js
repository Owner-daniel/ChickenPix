
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';

const emBreve = () =>
    Alert.alert('Em breve', 'Essa funcionalidade ainda está em desenvolvimento.');

export default function OpcoesPix() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const origem = params?.origem ? String(params.origem).trim() : '';

  const fecharTela = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/');
    }
  };

  // Mantém a conta de origem ao navegar para as próximas telas
  const ir = (pathname) =>
      router.push({ pathname, params: { ...params, origem } });

  return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.container}>
          <TouchableOpacity
              style={styles.closeButton}
              onPress={fecharTela}
              activeOpacity={0.7}
          >
            <Ionicons name="close" size={28} color="#2D2D2D" />
          </TouchableOpacity>

          <Text style={styles.title}>Opções Pix</Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.gridAcoes}>
              <TouchableOpacity
                  style={styles.itemGrid}
                  activeOpacity={0.7}
                  onPress={() => ir('/transferir')}
              >
                <View style={styles.circulo}>
                  <MaterialCommunityIcons
                      name="cash-multiple"
                      size={30}
                      color="#000000"
                  />
                </View>
                <Text style={styles.labelGrid}>Transferir</Text>
              </TouchableOpacity>

              <TouchableOpacity
                  style={styles.itemGrid}
                  activeOpacity={0.7}
                  onPress={() => ir('/pix-agendado')}
              >
                <View style={styles.circulo}>
                  <MaterialCommunityIcons
                      name="calendar-clock-outline"
                      size={30}
                      color="#000000"
                  />
                </View>
                <Text style={styles.labelGrid}>Pix Agendado</Text>
              </TouchableOpacity>

              <TouchableOpacity
                  style={styles.itemGrid}
                  activeOpacity={0.7}
                  onPress={() => ir('/limite-diario')}
              >
                <View style={styles.circulo}>
                  <MaterialCommunityIcons
                      name="tune-variant"
                      size={30}
                      color="#000000"
                  />
                </View>
                <Text style={styles.labelGrid}>Meus limites</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.secao}>
              <Text style={styles.secaoTitulo}>Preferências</Text>

              <TouchableOpacity
                  style={styles.opcaoRow}
                  activeOpacity={0.6}
                  onPress={() => ir('/chave')}
              >
                <View style={styles.opcaoEsquerda}>
                  <MaterialCommunityIcons
                      name="shield-key-outline"
                      size={24}
                      color="#000000"
                  />
                  <Text style={styles.opcaoTexto}>Gerenciar chaves</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#000000" />
              </TouchableOpacity>

              <TouchableOpacity
                  style={styles.opcaoRow}
                  activeOpacity={0.6}
                  onPress={() => ir('/extrato')}
              >
                <View style={styles.opcaoEsquerda}>
                  <MaterialCommunityIcons
                      name="file-document-outline"
                      size={24}
                      color="#000000"
                  />
                  <Text style={styles.opcaoTexto}>Extrato</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#000000" />
              </TouchableOpacity>

              <TouchableOpacity
                  style={styles.opcaoRowSemBorda}
                  activeOpacity={0.6}
                  onPress={emBreve}
              >
                <View style={styles.opcaoEsquerda}>
                  <MaterialCommunityIcons
                      name="bell-outline"
                      size={24}
                      color="#000000"
                  />
                  <Text style={styles.opcaoTexto}>Notificações Pix</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#000000" />
              </TouchableOpacity>
            </View>

            <View style={styles.divisorBloco} />

            <View style={styles.secao}>
              <Text style={styles.secaoTitulo}>Suporte</Text>

              <TouchableOpacity
                  style={styles.opcaoRowSemBorda}
                  activeOpacity={0.6}
                  onPress={emBreve}
              >
                <View style={styles.opcaoEsquerda}>
                  <MaterialCommunityIcons
                      name="alert-octagon-outline"
                      size={24}
                      color="#000000"
                  />
                  <Text style={styles.opcaoTexto}>
                    Contestação de transações Pix
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#000000" />
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1, paddingHorizontal: 20, backgroundColor: '#FFFFFF' },
  closeButton: { paddingTop: 12, paddingBottom: 16, width: 40 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#000000', marginBottom: 24 },
  gridAcoes: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 32,
  },
  itemGrid: { alignItems: 'center', width: 90 },
  circulo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#BCEBE3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  labelGrid: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'center',
  },
  secao: { paddingVertical: 8 },
  secaoTitulo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8A8A8E',
    marginBottom: 12,
  },
  opcaoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  opcaoRowSemBorda: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  opcaoEsquerda: { flexDirection: 'row', alignItems: 'center' },
  opcaoTexto: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000000',
    marginLeft: 16,
  },
  divisorBloco: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 },
});