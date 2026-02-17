import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { useAuth } from '../contexts/AuthContext';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [focusedInput, setFocusedInput] = useState<string | null>(null);
  const { login } = useAuth();

  // Animaciones
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // Animaciones más rápidas
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert(
        '⚠️ Campos Incompletos',
        'Por favor ingresa tu usuario y contraseña para continuar.',
        [{ text: 'Entendido', style: 'default' }]
      );
      return;
    }

    setIsLoading(true);
    try {
      await login(username.trim(), password);
      // La navegación se maneja automáticamente en el _layout.tsx
      console.log('✅ Login exitoso');
    } catch (error: any) {
      const errorMessage = error.message || 'No se pudo iniciar sesión';
      
      let title = '❌ Error de Inicio de Sesión';
      let message = errorMessage;
      
      // Mensajes específicos según el error
      if (errorMessage.includes('Invalid credentials') || 
          errorMessage.includes('incorrect') ||
          errorMessage.includes('not found')) {
        title = '🔒 Credenciales Incorrectas';
        message = 'El usuario o la contraseña que ingresaste son incorrectos. Por favor verifica tus datos e intenta nuevamente.\n\n💡 Nota: Las contraseñas están encriptadas con bcrypt para tu seguridad.';
      } else if (errorMessage.includes('Network') || 
                 errorMessage.includes('connection') ||
                 errorMessage.includes('timeout')) {
        title = '🌐 Error de Conexión';
        message = 'No se pudo conectar con el servidor. Verifica tu conexión a internet e intenta nuevamente.';
      } else if (errorMessage.includes('Server error')) {
        title = '⚙️ Error del Servidor';
        message = 'El servidor está experimentando problemas. Por favor intenta más tarde.';
      }
      
      Alert.alert(
        title,
        message,
        [{ text: 'Reintentar', style: 'default' }],
        { cancelable: true }
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = () => {
    router.push('./register');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Fondo decorativo */}
      <View style={styles.backgroundDecoration}>
        <View style={[styles.decorativeCircle, styles.circle1]} />
        <View style={[styles.decorativeCircle, styles.circle2]} />
        <View style={[styles.decorativeCircle, styles.circle3]} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim }
              ]
            }
          ]}
        >
          {/* Logo/Title */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <View style={styles.logoBackground}>
                <Text style={styles.logo}>♔</Text>
              </View>
            </View>
            <Text style={styles.title}>Chess Master</Text>
            <View style={styles.divider} />
            <Text style={styles.subtitle}>Inicia sesión para continuar</Text>
          </View>

          {/* Login Form */}
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <View style={styles.labelContainer}>
                <Text style={styles.labelIcon}>👤</Text>
                <Text style={styles.label}>Usuario</Text>
              </View>
              <View style={[
                styles.inputWrapper,
                focusedInput === 'username' && styles.inputWrapperFocused
              ]}>
                <TextInput
                  style={styles.input}
                  placeholder="Ingresa tu usuario"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={username}
                  onChangeText={setUsername}
                  onFocus={() => setFocusedInput('username')}
                  onBlur={() => setFocusedInput(null)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <View style={styles.labelContainer}>
                <Text style={styles.labelIcon}>🔒</Text>
                <Text style={styles.label}>Contraseña</Text>
              </View>
              <View style={[
                styles.inputWrapper,
                focusedInput === 'password' && styles.inputWrapperFocused
              ]}>
                <TextInput
                  style={styles.input}
                  placeholder="Ingresa tu contraseña"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedInput('password')}
                  onBlur={() => setFocusedInput(null)}
                  secureTextEntry
                  autoCapitalize="none"
                  editable={!isLoading}
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.forgotPasswordLink}
              onPress={() => Alert.alert(
                'Recuperar Contraseña',
                'Por favor, contacta al administrador para recuperar tu contraseña.',
                [{ text: 'Entendido' }]
              )}
              disabled={isLoading}
            >
              <Text style={styles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginButton, isLoading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <View style={styles.buttonGradient}>
                {isLoading ? (
                  <ActivityIndicator color="#0d1b2a" size="small" />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
                    <Text style={styles.buttonArrow}>→</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>

            {/* Skip Login - Solo para pruebas */}
            <TouchableOpacity
              style={styles.skipButton}
              onPress={() => router.replace('/game-selection')}
              disabled={isLoading}
              activeOpacity={0.7}
            >
              <Text style={styles.skipButtonText}>🔧 Saltar Login (Modo Pruebas)</Text>
            </TouchableOpacity>
          </View>

          {/* Register Link */}
          <View style={styles.footer}>
            <View style={styles.dividerLine} />
            <Text style={styles.footerText}>¿No tienes cuenta?</Text>
            <TouchableOpacity
              onPress={handleRegister}
              disabled={isLoading}
              style={styles.registerLink}
              activeOpacity={0.7}
            >
              <Text style={styles.registerLinkText}>Crear cuenta nueva</Text>
              <Text style={styles.registerLinkIcon}>✨</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  backgroundDecoration: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  decorativeCircle: {
    position: 'absolute',
    borderRadius: 1000,
    backgroundColor: 'rgba(255, 215, 0, 0.05)',
  },
  circle1: {
    width: 300,
    height: 300,
    top: -150,
    right: -100,
  },
  circle2: {
    width: 200,
    height: 200,
    bottom: -80,
    left: -50,
    backgroundColor: 'rgba(255, 215, 0, 0.03)',
  },
  circle3: {
    width: 150,
    height: 150,
    top: height * 0.3,
    left: -75,
    backgroundColor: 'rgba(255, 215, 0, 0.04)',
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoBackground: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  logo: {
    fontSize: 56,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: 8,
    letterSpacing: 1,
  },
  divider: {
    width: 60,
    height: 4,
    backgroundColor: Colors.accent,
    borderRadius: 2,
    marginVertical: 12,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.text.secondary,
    letterSpacing: 0.5,
  },
  form: {
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  labelIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inputWrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
  },
  inputWrapperFocused: {
    borderColor: Colors.accent,
    backgroundColor: 'rgba(255, 215, 0, 0.05)',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  input: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  forgotPasswordText: {
    fontSize: 13,
    color: Colors.accent,
    textDecorationLine: 'underline',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  loginButton: {
    borderRadius: 16,
    marginTop: 16,
    overflow: 'hidden',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  buttonGradient: {
    backgroundColor: Colors.accent,
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  loginButtonText: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  buttonArrow: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  skipButton: {
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 152, 0, 0.3)',
    alignItems: 'center',
  },
  skipButtonText: {
    color: '#ff9800',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  footer: {
    alignItems: 'center',
    marginTop: 32,
  },
  dividerLine: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 24,
  },
  footerText: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  registerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(255, 215, 0, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  registerLinkText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.5,
  },
  registerLinkIcon: {
    fontSize: 16,
    marginLeft: 8,
  },
});
