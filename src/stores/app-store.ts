import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEMO_USERS } from '@/data/auth-users';
import type { DemoUser, ThemeMode, UserRole } from '@/types/domain';

interface AppState {
  user: DemoUser | null;
  theme: ThemeMode;
  simulateApiError: boolean;
  occasionalErrorRate: number;
  commandOpen: boolean;
  mobileNavOpen: boolean;
  signIn: (user: DemoUser) => void;
  switchRole: (role: UserRole) => void;
  signOut: () => void;
  setTheme: (theme: ThemeMode) => void;
  setSimulateApiError: (enabled: boolean) => void;
  setOccasionalErrorRate: (rate: number) => void;
  setCommandOpen: (open: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      theme: 'system',
      simulateApiError: false,
      occasionalErrorRate: 0,
      commandOpen: false,
      mobileNavOpen: false,
      signIn: (user) => set({ user }),
      switchRole: (role) => set({ user: DEMO_USERS[role] }),
      signOut: () => set({ user: null, commandOpen: false, mobileNavOpen: false }),
      setTheme: (theme) => set({ theme }),
      setSimulateApiError: (simulateApiError) => set({ simulateApiError }),
      setOccasionalErrorRate: (occasionalErrorRate) => set({ occasionalErrorRate }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
    }),
    {
      name: 'kaffadesk_app_v1',
      partialize: (state) => ({
        user: state.user,
        theme: state.theme,
        simulateApiError: state.simulateApiError,
        occasionalErrorRate: state.occasionalErrorRate,
      }),
    },
  ),
);
