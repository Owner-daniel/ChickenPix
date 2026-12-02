import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import ItemTransacao from './ItemTransacao';

function ehHoje(dataHora) {
  const d = new Date(dataHora);
  if (Number.isNaN(d.getTime())) return false;
  const agora = new Date();
  return (
      d.getFullYear() === agora.getFullYear() &&
      d.getMonth() === agora.getMonth() &&
      d.getDate() === agora.getDate()
  );
}

export default function HistoricoTransferencia({
                                                 transacoes = [],
                                                 loading = false,
                                                 error = null,
                                               }) {
  const doDia = transacoes.filter((t) => ehHoje(t?.dataHora));

  return (
      <View style={styles.container}>
        <Text style={styles.titulo}>Histórico de Transferência</Text>
        <Text style={styles.subtitulo}>Hoje</Text>

        {loading && (
            <View style={styles.estadoCentro}>
              <ActivityIndicator size="small" color="#00A88F" />
              <Text style={styles.textoVazio}>Carregando movimentações...</Text>
            </View>
        )}

        {!loading && error && (
            <View style={styles.estadoCentro}>
              <Text style={styles.textoErro}>{error}</Text>
            </View>
        )}

        {!loading && !error && doDia.length === 0 && (
            <View style={styles.estadoCentro}>
              <Text style={styles.textoVazio}>Nenhuma transferência hoje.</Text>
            </View>
        )}

        {!loading &&
            !error &&
            doDia.map((item, idx) => (
                <ItemTransacao key={item?.id || idx} item={item} />
            ))}
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  subtitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  estadoCentro: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoVazio: {
    fontSize: 13,
    color: '#666666',
    marginTop: 6,
  },
  textoErro: {
    fontSize: 13,
    color: '#C62828',
    textAlign: 'center',
  },
});