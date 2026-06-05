const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * DataLake 3.0 – Metro Config
 * Adds .tflite asset extension for the on-device face model
 */
const config = {
  resolver: {
    assetExts: [
      ...getDefaultConfig(__dirname).resolver.assetExts,
      'tflite',   // TFLite model files
      'bin',      // binary embedding files
      'db',       // SQLite (not bundled, but just in case)
    ],
    sourceExts: [
      ...getDefaultConfig(__dirname).resolver.sourceExts,
      'cjs',
    ],
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,   // Faster startup
      },
    }),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
