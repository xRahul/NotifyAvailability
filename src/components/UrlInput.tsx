import React from 'react';
import { TextInput } from 'react-native';
import styles from '../Styles';
import { WatchConfig } from '../domain/watchConfig';

interface UrlInputProps {
  url: string;
  setUrl: (text: string) => void;
  persist: <K extends keyof WatchConfig>(key: K, value: WatchConfig[K]) => void;
  onSubmitEditing: () => void;
}

const UrlInput = ({ url, setUrl, persist, onSubmitEditing }: UrlInputProps) => {
  return (
    <TextInput
      style={styles.textInput}
      onChangeText={text => {
        setUrl(text);
      }}
      onEndEditing={e => {
        persist('url', e.nativeEvent.text);
      }}
      value={url}
      autoCorrect={false}
      enablesReturnKeyAutomatically
      keyboardType="url"
      placeholder="Enter URL https://..."
      placeholderTextColor="#64748b"
      returnKeyType="next"
      submitBehavior="submit"
      onSubmitEditing={onSubmitEditing}
      accessibilityLabel="URL input"
    />
  );
};

export default React.memo(UrlInput);

