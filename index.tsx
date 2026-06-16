import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useState } from 'react';
import { Alert, Button, FlatList, Image, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Interface medicamento
interface Medicamento {
  id: string;
  nome: string;
  horario: string;
  fotoUri?: string; 
}

// Interface histórico
interface HistoricoItem extends Medicamento {
  tomadoEm: string;
}

export default function App() {

  const [nome, setNome] = useState<string>('');
  const [horario, setHorario] = useState<string>('');
  const [fotoUri, setFotoUri] = useState<string | null>(null); 
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [historico, setHistorico] = useState<HistoricoItem[]>([]);

  useEffect(() => {
    (async () => {
      await Notifications.requestPermissionsAsync();
      
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permissão necessária', 'Precisamos de acesso à câmera para tirar foto do remédio.');
        }
      }
    })();
  }, []);

  const agendarNotificacao = async (nome: string, horario: string) => {
    const [hora, minuto] = horario.split(':').map(Number);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💊 Hora do medicamento",
        body: `Tomar ${nome}`,
      },
      trigger: {
        hour: hora,
        minute: minuto,
        repeats: true,
      } as Notifications.NotificationTriggerInput,
    });
  };

  const tirarFoto = async () => {
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled) {
      setFotoUri(result.assets[0].uri);
    }
  };

  // MÁSCARA
  const formatarHorario = (texto: string) => {
    let textoLimpo = texto.replace(/\D/g, '');

    // cortar restante
    if (textoLimpo.length > 4) {
      textoLimpo = textoLimpo.substring(0, 4);
    }

    // adicionar dois pontos
    if (textoLimpo.length > 2) {
      textoLimpo = textoLimpo.substring(0, 2) + ':' + textoLimpo.substring(2, 4);
    }

    setHorario(textoLimpo);
  };

  const horarioValido = (horario: string) => {
    const regex = /^([0-1]\d|2[0-3]):([0-5]\d)$/;
    return regex.test(horario);
  };

  const adicionarMedicamento = () => {
    if (!nome || !horario) {
      Alert.alert("Erro", "Preencha pelo menos nome e horário.");
      return;
    }

    if (!horarioValido(horario)) {
      Alert.alert("Erro", "Digite o horário válido no formato HH:MM (ex: 08:30)");
      return;
    }

    const novoMed: Medicamento = {
      id: Date.now().toString(),
      nome,
      horario,
      fotoUri: fotoUri || undefined, 
    };

    setMedicamentos([...medicamentos, novoMed]);
    agendarNotificacao(novoMed.nome, novoMed.horario);

    setNome('');
    setHorario('');
    setFotoUri(null); 
  };

  const tomarMedicamento = (med: Medicamento) => {
    const agora = new Date();
    const horaString = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    const registro: HistoricoItem = {
      ...med,
      tomadoEm: horaString, 
    };
    setHistorico([...historico, registro]);
  };

  const removerMedicamento = (id: string) => {
    const novaLista = medicamentos.filter(m => m.id !== id);
    setMedicamentos(novaLista);
  };

  return (
    <View style={styles.container}>

      <Text style={styles.titulo}>💊 Lembrete de Medicamentos</Text>

      <View style={styles.formContainer}>
        <TextInput
          style={styles.input}
          placeholder="Nome do medicamento (ex: Dipirona)"
          value={nome}
          onChangeText={setNome}
        />

        {/* INPUT DE HORÁRIO */}
        <TextInput
          style={styles.input}
          placeholder="Horário (apenas números, ex: 1430)"
          value={horario}
          onChangeText={formatarHorario}
          keyboardType="number-pad" 
          maxLength={5} 
        />

        <View style={styles.cameraArea}>
          <TouchableOpacity style={styles.botaoFoto} onPress={tirarFoto}>
            <Text style={styles.textoBotaoFoto}>📷 {fotoUri ? 'Trocar Foto' : 'Tirar Foto do Remédio'}</Text>
          </TouchableOpacity>
          
          {fotoUri && (
            <Image source={{ uri: fotoUri }} style={styles.previewFotoForm} />
          )}
        </View>

        <Button title="Adicionar medicamento" onPress={adicionarMedicamento} color="#007AFF" />
      </View>

      <Text style={styles.subtitulo}>Medicamentos cadastrados</Text>

      <FlatList
        data={medicamentos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            
            {item.fotoUri ? (
              <Image source={{ uri: item.fotoUri }} style={styles.fotoLista} />
            ) : (
              <View style={[styles.fotoLista, styles.semFoto]}>
                <Text style={styles.pílulaEmoji}>💊</Text>
              </View>
            )}

            <View style={styles.infoContainer}>
              <Text style={styles.nomeRemedio}>{item.nome}</Text>
              <Text style={styles.horarioRemedio}>{item.horario}</Text>
            </View>

            <View style={styles.botoesAcao}>
              <Button title="Tomar" onPress={() => tomarMedicamento(item)} color="#4CD964" />
              <Button title="Excluir" color="#FF3B30" onPress={() => removerMedicamento(item.id)} />
            </View>
          </View>
        )}
      />

      <Text style={styles.subtitulo}>Histórico recente (Últimas doses)</Text>
      <FlatList
        data={historico.slice(-5).reverse()}
        keyExtractor={(item, index) => item.id + index + item.tomadoEm} 
        renderItem={({ item }) => (
          <Text style={styles.textoHistorico}>
            ✅ {item.nome} em {item.tomadoEm}
          </Text>
        )}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, marginTop: 30, backgroundColor: '#F9F9F9' },
  titulo: { fontSize: 26, fontWeight: 'bold', marginBottom: 15, textAlign: 'center', color: '#333' },
  subtitulo: { fontSize: 20, fontWeight: '600', marginTop: 15, marginBottom: 10, color: '#555' },
  formContainer: { backgroundColor: '#fff', padding: 15, borderRadius: 12, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#DDD', padding: 12, marginBottom: 10, borderRadius: 8, fontSize: 16, backgroundColor: '#FAFAFA' },
  cameraArea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15, padding: 5 },
  botaoFoto: { backgroundColor: '#E0E0E0', padding: 12, borderRadius: 8, flex: 1, marginRight: 10, alignItems: 'center' },
  textoBotaoFoto: { color: '#333', fontWeight: '600', fontSize: 15 },
  previewFotoForm: { width: 60, height: 60, borderRadius: 8, borderWidth: 1, borderColor: '#CCC' },
  item: { backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', elevation: 1 },
  fotoLista: { width: 70, height: 70, borderRadius: 35, marginRight: 12 },
  semFoto: { backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E0E0E0' },
  pílulaEmoji: { fontSize: 30 },
  infoContainer: { flex: 1 },
  nomeRemedio: { fontWeight: 'bold', fontSize: 18, color: '#333' },
  horarioRemedio: { fontSize: 16, color: '#666', marginTop: 2 },
  botoesAcao: { gap: 8, marginLeft: 10 },
  textoHistorico: { fontSize: 15, paddingVertical: 4, color: '#444', borderBottomWidth: 1, borderBottomColor: '#EEE' },
});
