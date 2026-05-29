# Threat Model — ngx-secure-memory-shield

This document is an honest accounting of what this library does and does not protect against.

## Goals

Reduce the window in which user-entered form data sits as plaintext in browser memory between keystroke and HTTPS submission. Close the gap exploited by casual heap inspection, DevTools reads, and code paths that incidentally log or serialize `form.value`.

## In Scope (mitigated)

| Threat | Mitigation |
| --- | --- |
| `console.log(form.value)` accidentally exposing PII | `value` getter returns opaque tokens |
| DevTools heap snapshot inspecting `FormGroup` instance | Plaintext bytes live in a `WeakMap` registry, never on the control |
| RxJS pipelines (`valueChanges`) leaking plaintext to logging sinks | Stream emits opaque tokens; only `reveal()` produces plaintext |
| Malicious extension reading global `window.app.form.value` | Same — no plaintext on the form instance |
| `JSON.stringify(form.value)` in a generic logger | Serialized output contains only opaque tokens |
| Fragment buffer reuse exposing past values | Buffers are zero-filled on rotation and on `destroy()` |
| Long-lived keys | Per-fragment keys, rotated on every `setValue` |

## Out of Scope (NOT mitigated)

| Threat | Why not |
| --- | --- |
| Fully compromised JS runtime (e.g. attacker-controlled extension with arbitrary code execution) | The attacker can hook input events directly, before this library ever sees the value |
| Keylogger in the page | Operates upstream of the form |
| Network MITM | Solved by HTTPS — out of this library's layer |
| Persistent storage of revealed payloads | The application code that calls `reveal()` is responsible for not retaining the plaintext |
| Timing / side-channel attacks | XOR is constant-time enough for the threat model but no formal guarantee |
| Memory forensics on a paged-out heap | Browsers do not expose primitives to lock pages |

## Strategy Guarantees

The default `XorFragmentStrategy`:

- Generates a fresh `Uint8Array` key from `crypto.getRandomValues` per fragment.
- Splits the XOR'd payload into >=2 chunks (random split point) so the obfuscated bytes are not contiguous.
- Wipes (zero-fills) the key and chunks on `destroy()`.
- Reveals plaintext into a transient `Uint8Array` that is zero-filled in the `finally` block.

## Operational Guidance

- **Always submit revealed payloads over HTTPS.**
- Call `form.destroy()` when the form goes out of scope to wipe fragments eagerly (the `WeakMap` will also GC them with the control).
- Do not retain the return value of `reveal()` longer than necessary.
- Validators run against revealed values via a proxy that exposes plaintext only for the duration of the validator call.
