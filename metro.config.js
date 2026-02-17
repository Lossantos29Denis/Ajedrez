const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Configuración para socket.io-client
config.resolver.sourceExts.push('cjs');

// Resolver extensiones de módulos
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

module.exports = config;
