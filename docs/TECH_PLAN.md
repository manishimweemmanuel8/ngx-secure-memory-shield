# Project Tech Plan

# Project Description

**What is this app and why does it exist? Keep it short and concrete.**

- **Name:** ngx-secure-memory-shield
- **Summary:** An Angular library that extends Reactive Forms so user-entered field values live inside obfuscated, isolated in-memory fragments — never as plaintext on a `FormGroup` — until the moment they are transmitted over HTTPS, eliminating an entire class of client-side data inspection attacks for enterprise apps.

---

# Architecture & Tech Stack

**Decide how the pieces fit together and what tools you will use.**

- **Front end:** Angular 17+ (standalone APIs), TypeScript 5.x, RxJS — this is the consuming surface.
- **Back end:** None — this is a distributable npm package. A minimal demo app (Angular standalone) ships inside the workspace for showcase only.
- **Database:** None. Internal in-memory data structures only (`WeakMap`-backed fragment registries).
- **API style:** Public TypeScript API surface exported from the package entry point (no HTTP API). The demo app may call a mock HTTPS echo endpoint to prove the reveal-on-submit flow.
- **Infra notes (if any):**
  - Build: `ng-packagr` producing an Angular Package Format (APF) bundle.
  - Distribution: npm registry under a scoped name (e.g. `@rukoni/ngx-secure-memory-shield`).
  - Demo deployment: GitHub Pages.
  - Auth: none in the library; demo app is public.

---

# Project Goals

**Define success so you know when you are done.**

- **Primary goal:** Ship a zero-config, drop-in replacement for `FormGroup` / `FormControl` that automatically obfuscates field values in isolated memory and reveals them only on explicit submit.
- **Success criteria:**
    - `SecureFormGroup` and `SecureFormControl` mirror the Reactive Forms API closely enough that existing forms can migrate by changing imports.
    - Field values are never readable in plaintext from `formGroup.value`, `formGroup.controls.x.value`, or any long-lived reference between keystroke and submit.
    - An `obfuscation engine` based on XOR + ephemeral per-fragment keys + fragment splitting passes a documented threat-model checklist.
    - Published to npm with a working StackBlitz demo.
    - Deployed MVP: demo app live on GitHub Pages.
- **MVP scope:**
    - `SecureFormBuilder`, `SecureFormGroup`, `SecureFormControl`.
    - Pluggable `ObfuscationStrategy` interface with a default `XorFragmentStrategy`.
    - `reveal()` API returning plaintext synchronously at submit-time only.
    - `valueChanges` / `statusChanges` parity (emitting opaque tokens, not plaintext, unless explicitly revealed).
    - Validator compatibility (validators run against revealed-in-scope values internally).
    - Demo app with a form playground + a "memory inspector" panel.
    - Unit + integration test suite.
    - README + Compodoc API reference.

---

# Target Users & Business Problem

**Who is this for and what problem are you solving?**

- **Users:** Angular developers building enterprise applications that collect sensitive data — banking, fintech, health, KYC, payroll, government — where compliance reviewers care about client-side data handling.
- **Pain point:** Standard Angular `FormGroup` stores every keystroke as plaintext in browser memory. DevTools, malicious extensions, heap snapshots, and XSS-adjacent reads can expose PII between input and submission. Developers either ignore this gap or hand-roll fragile per-field encryption.
- **Value:** A single import swap automatically isolates and obfuscates form data in-memory, closing the gap with no per-field developer effort and with a familiar Reactive Forms API.

---

# Competitive / Market Research

**Show awareness of what else exists in this space.**

- **Competitors:**
    - Angular's stock `FormGroup` / `FormBuilder` — no memory protection.
    - Generic browser-side crypto utilities (`crypto-js`, `SubtleCrypto`) used ad-hoc per-control — leaky, manual, easy to forget.
    - Field-level masking libraries (UI-only) — protect display, not memory.
- **Differentiation:** Reactive-Forms-native, transparent, automatic. Developers do not encrypt fields — they replace one import. Obfuscation lives at the control layer, not the UI layer, and survives `valueChanges` propagation.

---

# User Acquisition Strategy

**Explain how people would realistically find and start using your app.**

- **Initial outreach:** Publish to npm; announcement posts on dev.to, Medium, and LinkedIn; share in the Angular subreddit, Angular Discord, and r/Angular2; submit to the Angular Community newsletter and "This Week in Angular."
- **Landing page:** GitHub Pages site doubling as the demo, with a short pitch, code snippet, threat-model summary, and "Try it on StackBlitz" button.
- **Demo accounts / onboarding:** No accounts needed — a live StackBlitz template, a "before/after" memory inspector demo, and a one-line `npm i` instruction in the README.

---

# User Stories

**Write clear stories for MVP first, then stretch ideas.**

- **MVP user stories:**
    - As an Angular developer, I can replace `FormBuilder` with `SecureFormBuilder` so that all my form values are obfuscated in memory with no other code changes.
    - As an Angular developer, I can call `form.reveal()` at submission time so that I get a plaintext payload exactly when I need to send it over HTTPS.
    - As an Angular developer, I can attach the same validators I already use so that validation behaves identically to stock Reactive Forms.
    - As an Angular developer, I can open my browser DevTools and confirm that no plaintext field values are visible in the form instance.
    - As an Angular developer, I can subscribe to `valueChanges` without leaking plaintext to RxJS operators or logging pipelines.
- **Stretch stories:**
    - As an Angular developer, I can plug in a custom `ObfuscationStrategy` so that I can use my organization's preferred scheme.
    - As an Angular developer, I can configure per-field policies (e.g. "this field is always obfuscated; this one is not") so that performance-sensitive forms stay fast.
    - As an Angular developer, I can use this with Angular Signals so that signal-based forms get the same protection.

---

# UI / Feature Set

**Outline what users will see and do at a high level.**

- **Core user flows (demo app):**
    - Flow 1: Open the demo, fill a sample KYC form, and watch the live "memory inspector" panel show only obfuscated fragments while typing.
    - Flow 2: Click "Submit" and see the revealed plaintext payload appear in a network-mock panel, proving reveal-on-submit.
    - Flow 3: Toggle between `FormGroup` and `SecureFormGroup` side-by-side to compare what is visible in `form.value`.
- **Essential UI components (demo app):**
    - Form playground (the sample form).
    - Memory inspector panel (live JSON view of internal state).
    - Strategy switcher (default XOR-fragment vs. alternative strategies).
- **Feature highlights (library):**
    - Drop-in `SecureFormBuilder` API parity.
    - Pluggable obfuscation strategy interface.
    - WeakMap-isolated fragment registry — fragments garbage-collected with their controls.
    - Reveal-on-submit hook + automatic key destruction after reveal.

---

# Data Model & Schema Design

**List entities and how they relate.**

- **Entities (internal, in-memory only):**
    - `SecureFragment`: an opaque, obfuscated representation of a single field value (bytes + metadata, no plaintext).
    - `ObfuscationKey`: an ephemeral per-fragment key, never persisted, rotated on each `setValue`.
    - `FragmentRegistry`: a `WeakMap<SecureFormControl, SecureFragment>` keeping fragments isolated per control instance.
    - `ObfuscationStrategy`: interface with `obfuscate(plain) → SecureFragment` and `reveal(fragment) → plain`.
- **Relationships:**
    - Each `SecureFormControl` owns exactly one `SecureFragment` at a time (replaced on mutation).
    - Each `SecureFragment` is bound to exactly one `ObfuscationKey`.
    - `SecureFormGroup` aggregates `SecureFormControl` children but never holds plaintext itself.
- **Draft schema:**

    ```
    SecureFragment(id, bytes, keyRef, createdAt)
    ObfuscationKey(id, material, createdAt, destroyedAt?)
    FragmentRegistry(controlRef → SecureFragment)
    ObfuscationStrategy(obfuscate, reveal, rotateKey)
    ```

---

# API Design

**List main endpoints and what they return.**

This package has no HTTP endpoints. The table below describes the **public TypeScript API surface** consumers will import.

- **Public API table:**

    | Export | Kind | Purpose | Inputs | Returns |
    | --- | --- | --- | --- | --- |
    | `SecureFormBuilder` | Injectable service | Drop-in replacement for `FormBuilder` | `group(config)`, `control(value, validators?)` | `SecureFormGroup` / `SecureFormControl` |
    | `SecureFormGroup` | Class | Obfuscated `FormGroup` | Same constructor shape as `FormGroup` | Instance with `value` returning opaque tokens |
    | `SecureFormControl` | Class | Obfuscated `FormControl` | Same constructor shape as `FormControl` | Instance with internal `SecureFragment` |
    | `form.reveal()` | Method | Return plaintext payload at submit-time | none | `{ [key: string]: unknown }` |
    | `control.reveal()` | Method | Return plaintext for one control | none | `unknown` |
    | `form.destroy()` | Method | Wipe all fragments + keys eagerly | none | `void` |
    | `ObfuscationStrategy` | Interface | Pluggable obfuscation contract | `obfuscate`, `reveal`, `rotateKey` | implementer-defined |
    | `provideSecureForms(config?)` | Provider fn | Standalone-style DI setup | optional `{ strategy }` | `EnvironmentProviders` |

---

# Security Considerations

**Plan for auth and safe input.**

- **Auth:** N/A for the library itself. Demo app has no auth.
- **Authorization:** N/A — single-user, client-side.
- **Best practices:**
    - **Threat model addressed:** browser DevTools heap inspection, casual `console.log(form.value)` leaks, malicious extensions reading global form references, memory dumps, XSS payloads that exfiltrate `form.value`.
    - **Threat model NOT addressed (documented honestly):** a fully compromised JS runtime can always intercept input — this package raises the cost of casual inspection, it does not provide cryptographic confidentiality against an attacker with arbitrary code execution.
    - **Mitigations:** XOR + ephemeral key per fragment; fragment splitting to avoid contiguous plaintext-shaped buffers; `WeakMap` registry so plaintext-adjacent state is never globally reachable; keys destroyed immediately after `reveal()`; no plaintext retained in RxJS subjects (subjects emit opaque tokens).
    - **Input safety:** validators run inside a tightly scoped reveal that never escapes the validator boundary.
    - **Transport:** library documents that consumers MUST submit revealed payloads only over HTTPS.

---

# Performance Considerations

**Make it fast and predictable.**

- **Client performance:**
    - Obfuscation is O(n) in field length with cheap XOR — negligible on realistic form inputs.
    - `setValue` / `patchValue` add one obfuscation pass per mutation; benchmarked target: < 0.5 ms per field on mid-range hardware.
    - `valueChanges` emits opaque tokens (no obfuscation cost on subscribe).
    - `reveal()` is the only hot path that touches plaintext — invoked once per submit.
- **Caching plan:**
    - No caching of plaintext anywhere.
    - Obfuscated fragments are the only cached representation, replaced on each mutation.
    - Fragments are eligible for GC the moment their owning control is destroyed (via `WeakMap`).

---

# Prototyping & UI Design

**Sketch the core screens and look.**

- **Key screens (demo app):**
    - Landing / pitch screen with code snippet.
    - Form playground with the sample KYC form.
    - Live memory inspector panel.
    - Strategy comparison view.
- **Visual direction:** Clean, minimal, "developer tool" aesthetic — monospace accents, neutral palette, dark mode default. Inspired by tools like Redux DevTools and the Angular DevTools extension.
- **Tools:** Figma for screen sketches; Angular Material or Tailwind for the demo app UI.

---

# Testing Strategy

**Decide how you will prove it works.**

- **Unit tests:**
    - `SecureFormControl` / `SecureFormGroup` API parity with stock Angular controls.
    - `ObfuscationStrategy` contract tests against the default XOR-fragment strategy.
    - `reveal()` correctness round-trips for all primitive value types and nested groups.
    - Validator integration (sync + async).
- **Integration and E2E tests:**
    - A host Angular component using `SecureFormBuilder` end-to-end, asserting that `form.value` never contains plaintext.
    - "Memory snapshot" tests: serialize the form instance and grep for known plaintext markers — fail if found.
    - Demo app E2E with Playwright: fill, inspect, submit, assert payload integrity.
- **Tools:** Jest (or Karma + Jasmine, whichever the Angular CLI generates) for unit/integration; Playwright for the demo app E2E.

---

# Analytics & Observability

**Plan how you'll measure usage, track errors, and monitor performance.**

- **Error tracking:** Sentry in the demo app only; the library itself ships zero telemetry (security packages cannot phone home).
- **Usage analytics:** npm download counts via npmjs.com, GitHub stars / issues / discussions, StackBlitz fork counts.
- **Performance monitoring:** Benchmark harness in the repo running on CI, tracking obfuscate/reveal microbenchmarks across releases; results posted to a `BENCHMARKS.md` file.
- **Logging:** Library logs nothing by default. An optional `debug` flag enables structured console logs in development only (never in production builds, never containing plaintext).
- **Stretch goal:** A simple dashboard on the demo site showing download/star trends pulled from public APIs.

---

# Branching Strategy

**Define how code will be organized, collaborated on, and merged.**

- **Main branch:** `main` — protected, only releases land here.
- **Development branch:** `develop` — integration branch where feature branches merge before reaching `main`.
- **Feature branches:** `feat/*`, `fix/*`, `chore/*` — one branch per unit of work, merged back into `develop` via PR.
- **Pull requests:** Required for every merge; CI (lint + test + build) must pass; at least one self-review checklist completed.
- **Commit conventions:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
- **Release process:** `semantic-release` on `main` cuts npm releases automatically based on commit messages; tags pushed to GitHub; demo site redeployed on tag.

---

# Deployment Plan

**How it ships and runs.**

- **Hosting:**
    - Library: published to the npm registry.
    - Demo app + docs: GitHub Pages from the `gh-pages` branch.
- **CI/CD:** GitHub Actions — workflows for lint, test, build, benchmark, and release (`semantic-release` for npm + Pages deploy for the demo).
- **Secrets:** `NPM_TOKEN` and `GITHUB_TOKEN` in GitHub Actions secrets; no runtime secrets exist (no backend).

---

# Project Timeline & Milestones

**Break the work into phases so progress is easier to track.**

- **Week 1–2:** Workspace scaffold (`ng new` workspace + library + demo app), `ng-packagr` setup, CI skeleton, README stub, threat-model doc.
- **Week 3–4:** Core wrappers — `SecureFormControl`, `SecureFormGroup`, `SecureFormBuilder`; default `XorFragmentStrategy`; `reveal()` / `destroy()` APIs; unit tests.
- **Week 5–6:** Demo app — form playground, memory inspector, strategy switcher; integration + E2E tests; benchmark harness; observability polish.
- **Week 7–8:** Docs (README, Compodoc, StackBlitz template), launch landing page on GitHub Pages, npm publish via `semantic-release`, announcement posts.

---

# Future Roadmap

**Keep a parking lot for later.**

- **Non-MVP features:**
    - SSR-safe mode (Angular Universal compatibility).
    - Angular Signals integration (`SecureSignal`, `secureModel`).
    - Additional obfuscation strategies (AES-GCM via `SubtleCrypto`, shuffled byte fragments, time-rotating keys).
    - Per-field policies and field-level audit logs.
    - Schematics: `ng add @rukoni/ngx-secure-memory-shield` and `ng generate secure-form`.
    - Integration recipes for popular UI kits (Angular Material, PrimeNG, Taiga UI).

---

# Documentation & Developer Experience

**Plan how others (or future you) will understand and work with this project.**

- **README:** Install command, 30-second quickstart snippet, link to demo, threat-model summary, FAQ, contribution guide.
- **API Docs:** Compodoc-generated reference hosted on the GitHub Pages site; inline TSDoc on every public export; example StackBlitz embedded in the docs landing page.

---

*use this to move your tickets along as you work through them.*
