import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { register } = useAuth();

  const validateForm = () => {
    if (!username.trim()) {
      Alert.alert(
        '👤 Usuario Requerido', 
        'Por favor ingresa un nombre de usuario.',
        [{ text: 'Entendido' }]
      );
      return false;
    }
    if (username.length < 3) {
      Alert.alert(
        '📏 Usuario Muy Corto', 
        'El nombre de usuario debe tener al menos 3 caracteres.',
        [{ text: 'Entendido' }]
      );
      return false;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert(
        '📧 Email Inválido', 
        'Por favor ingresa un email válido (ej: usuario@email.com).',
        [{ text: 'Entendido' }]
      );
      return false;
    }
    if (!password) {
      Alert.alert(
        '🔒 Contraseña Requerida', 
        'Por favor ingresa una contraseña.',
        [{ text: 'Entendido' }]
      );
      return false;
    }
    if (password.length < 6) {
      Alert.alert(
        '🔐 Contraseña Débil', 
        'La contraseña debe tener al menos 6 caracteres para tu seguridad.\n\n💡 Será encriptada con bcrypt.',
        [{ text: 'Entendido' }]
      );
      return false;
    }
    if (password !== confirmPassword) {
      Alert.alert(
        '🔁 Contraseñas No Coinciden', 
        'Las contraseñas que ingresaste no son iguales. Por favor verifica.',
        [{ text: 'Entendido' }]
      );
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const trimmedEmail = email.trim();
      await register(username.trim(), password, trimmedEmail || undefined);
      console.log('✅ Registro exitoso');
    } catch (error: any) {
      const errorMessage = error?.message || 'No se pudo crear la cuenta';
      
      let title = '❌ Error de Registro';
      let message = errorMessage;
      
      // Mensajes específicos según el error
      if (errorMessage.includes('already exists') || 
          errorMessage.includes('existe')) {
        title = '⚠️ Usuario o Email en Uso';
        message = 'El nombre de usuario o email que ingresaste ya está registrado. Por favor elige otro.';
      } else if (errorMessage.includes('Invalid email')) {
        title = '📧 Email Inválido';
        message = 'El formato del email no es válido. Por favor ingresa un email correcto (ej: usuario@email.com).';
      } else if (errorMessage.includes('Password must be')) {
        title = '🔒 Contraseña Débil';
        message = 'La contraseña debe tener al menos 6 caracteres. Por favor elige una contraseña más segura.';
      } else if (errorMessage.includes('Network') || 
                 errorMessage.includes('connection')) {
        title = '🌐 Error de Conexión';
        message = 'No se pudo conectar con el servidor. Verifica tu conexión a internet e intenta nuevamente.';
      }
      
      Alert.alert(
        title,
        message + '\n\n💡 Nota: Tu contraseña será encriptada con bcrypt para tu seguridad.',
        [{ text: 'Entendido', style: 'default' }],
        { cancelable: true }
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Crear Cuenta</Text>
            <Text style={styles.subtitle}>Únete a la comunidad</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Usuario *</Text>
              <TextInput
                style={styles.input}
                placeholder="Tu nombre de usuario"
                placeholderTextColor="#888"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email (opcional)</Text>
              <TextInput
                style={styles.input}
                placeholder="tu@email.com"
                placeholderTextColor="#888"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Contraseña *</Text>
              <TextInput
                style={styles.input}
                placeholder="Mínimo 6 caracteres"
                placeholderTextColor="#888"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!isLoading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Confirmar Contraseña *</Text>
              <TextInput
                style={styles.input}
                placeholder="Repite tu contraseña"
                placeholderTextColor="#888"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                editable={!isLoading}
              />
            </View>

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.buttonText}>Registrarse</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Ya tienes cuenta?</Text>
            <TouchableOpacity onPress={() => router.back()} disabled={isLoading}>
              <Text style={styles.link}>Inicia Sesión</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
  },
  form: {
    width: '100%',
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: '#CCC',
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#FFF',
  },
  button: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  footerText: {
    fontSize: 14,
    color: '#999',
  },
  link: {
    fontSize: 14,
    color: Colors.accent,
    fontWeight: 'bold',
    marginLeft: 6,
  },
});
