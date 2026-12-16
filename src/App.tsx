import React, { useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

import UrlInput from './components/UrlInput';
import SearchInput from './components/SearchInput';
import SettingsSwitch from './components/SettingsSwitch';
import PlatformPicker from './components/PlatformPicker';
import { WEB_PLATFORM_DESKTOP, USER_AGENT_DESKTOP } from './constants';
import { boolToYesNo } from './domain/codec';
import { WebPlatformType, YesNo } from './domain/watchConfig';
import { formatCheckResult } from './domain/checkDecision';
import { isSameOriginTarget } from './domain/urlPolicy';
import { formatRelativeTime } from './domain/relativeTime';
import { useWatchConfig } from './hooks/useWatchConfig';
import styles from './Styles';

function App(): React.JSX.Element {
  const {
    config,
    loading,
    formError,
    persist,
    patchConfig,
    startWatchFlow,
    stopWatchFlow,
  } = useWatchConfig();

  const searchTextInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const webViewRef = useRef<React.ComponentRef<typeof WebView>>(null);

  const refreshWebView = (): void => {
    webViewRef.current?.reload();
  };

  const handlePlatformChange = (itemValue: WebPlatformType): void => {
    patchConfig({ webPlatformType: itemValue });
    persist('webPlatformType', itemValue);
    refreshWebView();
  };

  const handleUrlSubmit = useCallback((): void => {
    searchTextInputRef.current?.focus();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="always"
      >
        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Notify Availability</Text>
          <Text style={styles.headerSubtitle}>
            Monitor webpage keyword & stock availability in background
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Target Configuration</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Webpage URL</Text>
            <UrlInput
              url={config.url}
              setUrl={text => patchConfig({ url: text })}
              persist={persist}
              onSubmitEditing={handleUrlSubmit}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Search String / Keyword</Text>
            <SearchInput
              ref={searchTextInputRef}
              searchText={config.searchText}
              setSearchText={text =>
                patchConfig({ searchText: text })
              }
              persist={persist}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Watch Settings</Text>
          <SettingsSwitch
            label="Case Sensitive Search:"
            value={config.caseSensitiveSearch === 'yes'}
            onValueChange={value => {
              const valStr: YesNo = boolToYesNo(value);
              patchConfig({ caseSensitiveSearch: valStr });
              persist('caseSensitiveSearch', valStr);
            }}
          />
          <View style={styles.divider} />
          <SettingsSwitch
            label="Search Absence of Text:"
            value={config.searchAbsence === 'yes'}
            onValueChange={value => {
              const valStr: YesNo = boolToYesNo(value);
              patchConfig({ searchAbsence: valStr });
              persist('searchAbsence', valStr);
            }}
          />
          <View style={styles.divider} />
          <PlatformPicker
            selectedValue={config.webPlatformType}
            onValueChange={handlePlatformChange}
          />
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Monitor Status:</Text>
            <View
              style={[
                styles.statusBadge,
                config.taskSet === 'yes'
                  ? styles.statusBadgeActive
                  : styles.statusBadgeIdle,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  config.taskSet === 'yes'
                    ? styles.statusBadgeTextActive
                    : styles.statusBadgeTextIdle,
                ]}
              >
                {config.taskSet === 'yes' ? 'ACTIVE' : 'IDLE'}
              </Text>
            </View>
          </View>
          <Text style={styles.lastCheckedText}>
            {`Last Checked: ${formatRelativeTime(config.lastChecked)}`}
          </Text>
          <Text
            style={[
              styles.resultText,
              config.lastResult === 'error' && styles.errorText,
            ]}
          >
            {`Last Result: ${formatCheckResult(
              config.lastResult,
              config.lastError,
            )}`}
          </Text>
        </View>

        {formError !== null && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        )}

        <View style={styles.buttonContainer}>
          {config.taskSet === 'no' && (
            <Button
              title="Start Checking"
              disabled={loading}
              onPress={startWatchFlow}
              color="#2563eb"
            />
          )}

          {config.taskSet === 'yes' && (
            <Button
              title="Stop Checking"
              onPress={stopWatchFlow}
              color="#dc2626"
            />
          )}
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        )}

        {config.taskSet === 'yes' && config.url !== '' && (
          <View style={styles.webviewCard}>
            <View style={styles.webviewHeader}>
              <Text style={styles.webviewHeaderText}>Live Webpage Preview</Text>
            </View>
            <WebView
              ref={webViewRef}
              style={styles.webview}
              source={{ uri: config.url }}
              originWhitelist={['https://*']}
              onShouldStartLoadWithRequest={({ url }) =>
                isSameOriginTarget(url, config.url)
              }
              setSupportMultipleWindows={false}
              allowFileAccess={false}
              allowFileAccessFromFileURLs={false}
              allowUniversalAccessFromFileURLs={false}
              mixedContentMode="never"
              javaScriptEnabled
              userAgent={
                config.webPlatformType === WEB_PLATFORM_DESKTOP
                  ? USER_AGENT_DESKTOP
                  : undefined
              }
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  </SafeAreaProvider>
  );
}

export default App;

