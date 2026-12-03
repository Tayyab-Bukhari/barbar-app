import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { TokenStorage } from './api';

const KEY = 'barbar.refresh-token';

/**
 * Keychain / Keystore on devices. On web the token lives in `sessionStorage`, which is readable by
 * any script on the page: put the API behind an HttpOnly cookie before real customers use the web app.
 */
export const secureTokenStorage: TokenStorage =
  Platform.OS === 'web'
    ? {
        load: async () => globalThis.sessionStorage?.getItem(KEY) ?? null,
        save: async (token) => globalThis.sessionStorage?.setItem(KEY, token),
        clear: async () => globalThis.sessionStorage?.removeItem(KEY),
      }
    : {
        load: () => SecureStore.getItemAsync(KEY),
        save: (token) => SecureStore.setItemAsync(KEY, token),
        clear: () => SecureStore.deleteItemAsync(KEY),
      };
