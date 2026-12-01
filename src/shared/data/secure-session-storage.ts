import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { SessionStorage } from './mock';

const KEY = 'barbar.session';

/**
 * Keychain / Keystore on devices. On web the mock keeps the id for the browser tab only;
 * a real backend should use an HttpOnly cookie there.
 */
export const secureSessionStorage: SessionStorage =
  Platform.OS === 'web'
    ? {
        load: async () => globalThis.sessionStorage?.getItem(KEY) ?? null,
        save: async (userId) => globalThis.sessionStorage?.setItem(KEY, userId),
        clear: async () => globalThis.sessionStorage?.removeItem(KEY),
      }
    : {
        load: () => SecureStore.getItemAsync(KEY),
        save: (userId) => SecureStore.setItemAsync(KEY, userId),
        clear: () => SecureStore.deleteItemAsync(KEY),
      };
