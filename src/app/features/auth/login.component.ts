import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BrandMarkComponent } from '../../shared/ui/brand-mark.component';

type AuthMode = 'signin' | 'signup';

// Starts with A-Z, contains at least 1 number, 1 special character, and is 8+ characters total
const STRONG_PASSWORD_PATTERN = /^[A-Z](?=.*\d)(?=.*[^A-Za-z0-9]).{7,}$/;

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, BrandMarkComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly mode = signal<AuthMode>('signin');
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly infoMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    fullName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  setMode(nextMode: AuthMode): void {
    if (this.mode() === nextMode) {
      return;
    }

    this.mode.set(nextMode);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    const nameControl = this.form.controls.fullName;
    const passwordControl = this.form.controls.password;

    if (nextMode === 'signup') {
      nameControl.setValidators([Validators.required, Validators.minLength(2)]);
      passwordControl.setValidators([
        Validators.required,
        Validators.pattern(STRONG_PASSWORD_PATTERN),
      ]);
    } else {
      nameControl.clearValidators();
      passwordControl.setValidators([Validators.required]);
    }

    nameControl.updateValueAndValidity();
    passwordControl.updateValueAndValidity();
  }

  async submit(): Promise<void> {
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const { fullName, email, password } = this.form.getRawValue();

    try {
      if (this.mode() === 'signin') {
        const result = await this.auth.signIn(email, password);
        if (result.error) {
          this.errorMessage.set(result.error);
          return;
        }
        await this.router.navigateByUrl('/incidents');
        return;
      }

      const result = await this.auth.signUp(fullName, email, password);
      if (result.error) {
        this.errorMessage.set(result.error);
        return;
      }

      if (result.needsEmailConfirmation) {
        this.infoMessage.set(
          'Account created. Confirm your email from your inbox, then sign in.'
        );
        this.setMode('signin');
        return;
      }

      await this.router.navigateByUrl('/incidents');
    } finally {
      this.submitting.set(false);
    }
  }
}