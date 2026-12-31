import { Injectable, computed, inject, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { UserProfile, UserRole } from '../../shared/models/ackline.models';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly readyPromise: Promise<void>;

  readonly session = signal<Session | null>(null);
  readonly profile = signal<UserProfile | null>(null);
  readonly authReady = signal(false);

  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly userRole = computed<UserRole | null>(() => this.profile()?.role ?? null);
  readonly isAdmin = computed(() => this.userRole() === 'admin');
  readonly canManageIncidents = computed(() => {
    const role = this.userRole();
    return role === 'admin' || role === 'agent';
  });

  readonly displayName = computed(() => {
    const fullName = this.profile()?.full_name?.trim();
    if (fullName) {
      return fullName;
    }
    const email = this.session()?.user.email;
    return email ? email.split('@')[0] : 'User';
  });

  constructor() {
    this.readyPromise = this.initializeSession();

    this.supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') {
        return;
      }

      this.session.set(session);

      if (!session?.user) {
        this.profile.set(null);
        return;
      }

      // Defer profile query outside Supabase's auth lock callback to avoid deadlocks.
      const userId = session.user.id;
      setTimeout(() => {
        void this.loadProfile(userId);
      }, 0);
    });
  }

  async waitUntilReady(): Promise<void> {
    await this.readyPromise;
  }

  async signIn(email: string, password: string): Promise<{ error: string | null }> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: error.message };
    }

    this.session.set(data.session);
    if (data.session?.user) {
      await this.loadProfile(data.session.user.id);
    }

    return { error: null };
  }

  async signUp(
    fullName: string,
    email: string,
    password: string
  ): Promise<{ error: string | null; needsEmailConfirmation: boolean }> {
    const { data, error } = await this.supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (error) {
      return { error: error.message, needsEmailConfirmation: false };
    }

    if (!data.session) {
      return { error: null, needsEmailConfirmation: true };
    }

    this.session.set(data.session);
    await this.loadProfile(data.session.user.id);
    return { error: null, needsEmailConfirmation: false };
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut();
    this.session.set(null);
    this.profile.set(null);
  }

  private async initializeSession(): Promise<void> {
    try {
      const { data } = await this.supabase.auth.getSession();
      this.session.set(data.session);
      if (data.session?.user) {
        await this.loadProfile(data.session.user.id);
      }
    } finally {
      this.authReady.set(true);
    }
  }

  private async loadProfile(userId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      this.profile.set(null);
      return;
    }

    this.profile.set(data as UserProfile);
  }
}