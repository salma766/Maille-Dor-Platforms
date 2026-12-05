import 'server-only';
import type { Store } from './store';
import { localStore } from './local';
import { supabaseStore, supabaseConfigured } from './supabase';

/** Supabase si configuré, sinon stockage local de démonstration. */
export function getStore(): Store {
  return supabaseConfigured ? supabaseStore : localStore;
}
