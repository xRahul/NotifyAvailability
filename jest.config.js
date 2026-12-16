module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest.setup.js'],
  testTimeout: 30000,
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?@?react-native|@react-native(-community)?|@testing-library|react-native-webview|react-native-notify-kit|react-native-background-fetch|@react-native-picker)',
  ],
};
