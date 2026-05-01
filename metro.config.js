const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support loading .glb / .gltf / .bin model files as assets
config.resolver.assetExts.push('glb', 'gltf', 'bin', 'wasm');

module.exports = config;
