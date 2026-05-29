# ngx-secure-memory-shield

> Angular Reactive Forms, but field values live in obfuscated, isolated in-memory fragments — never as plaintext on a `FormGroup` — until you explicitly `reveal()` them at submit time.

## Install

```bash
npm i ngx-secure-memory-shield
```

Peer deps: `@angular/core`, `@angular/forms` (17+), `rxjs` 7+.

## Quickstart

```ts
import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { SecureFormBuilder, provideSecureForms } from 'ngx-secure-memory-shield';

bootstrapApplication(AppComponent, {
  providers: [provideSecureForms()],
});

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `<form [formGroup]="form" (ngSubmit)="submit()">...</form>`,
})
export class AppComponent {
  private fb = inject(SecureFormBuilder);
  form = this.fb.group({
    accountNumber: ['', Validators.required],
    nationalId: ['', Validators.required],
  });

  submit() {
    // `this.form.value` returns opaque tokens — safe to log.
    // `reveal()` produces the plaintext payload exactly when needed.
    const payload = this.form.reveal();
    this.http.post('/api/submit', payload).subscribe();
  }
}
```

## What it protects against

| Threat | Addressed |
| --- | --- |
| `console.log(form.value)` leaks | Yes |
| DevTools heap inspection of `FormGroup` | Yes |
| Malicious extensions reading global form refs | Yes |
| Plaintext leaking through `valueChanges` to RxJS / logging | Yes |
| XSS payload exfiltrating `form.value` | Yes |
| Fully compromised JS runtime intercepting keystrokes | **No** (no library can) |

## API

- `SecureFormBuilder` — drop-in for `FormBuilder` (`group`, `control`, `array`).
- `SecureFormControl`, `SecureFormGroup`, `SecureFormArray` — extend the stock classes.
- `form.reveal()` / `control.reveal()` — return plaintext synchronously.
- `form.destroy()` / `control.destroy()` — wipe fragments + keys eagerly.
- `provideSecureForms({ strategy })` — register a custom `ObfuscationStrategy`.

See [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) for the full threat model.

## License

MIT
