# Deployment Guide — Publishing `ngx-secure-memory-shield` to npm

This guide covers everything from a one-time manual publish to fully automated releases via GitHub Actions + `semantic-release`.

---

## 1. Prerequisites

- **Node** 20 LTS (matches CI).
- **npm** account with publish rights → https://www.npmjs.com/signup
- **GitHub** repo for the library (public).
- For automated release: an npm **automation token** and a GitHub repo with Actions enabled.

Verify locally:

```bash
node -v   # v20.x
npm -v
npm whoami   # should print your npm username
```

---

## 2. One-Time Setup

### 2.1 Confirm the package name is available

```bash
npm view ngx-secure-memory-shield
# E404 = available. Otherwise pick a different name in package.json.
```

### 2.2 Update `package.json` metadata

Before the first publish, set in [package.json](../package.json):

- `repository.url` → your real GitHub URL
- `author` → your name / email
- `homepage`, `bugs.url` (optional but recommended)

### 2.3 Initialize git + push

```bash
git init -b main
git add .
git commit -m "chore: initial commit"
git remote add origin git@github.com:<you>/ngx-secure-memory-shield.git
git push -u origin main
```

---

## 3. Local Smoke Test (Recommended Before Every Release)

```bash
npm ci
npm run lint
npm test
npm run build
```

The build emits a publish-ready package in [dist/](../dist/). Inspect it:

```bash
ls dist/                  # expect: package.json, fesm2022/, esm2022/, *.d.ts, README.md
cat dist/package.json     # version, peerDeps, no scripts/devDeps (ng-packagr strips them)
```

### Pack and install into a scratch app

```bash
cd dist
npm pack                  # produces ngx-secure-memory-shield-<version>.tgz

# In a separate Angular 17+ test app:
npm i /absolute/path/to/ngx-secure-memory-shield-<version>.tgz
```

In the scratch app's `main.ts`:

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideSecureForms, SecureFormBuilder } from 'ngx-secure-memory-shield';

bootstrapApplication(AppComponent, { providers: [provideSecureForms()] });
```

Then in a component:

```ts
const fb = inject(SecureFormBuilder);
const form = fb.group({ a: 'SECRET' });
console.log(form.value);    // { a: '__sms_<uuid>__' }
console.log(form.reveal()); // { a: 'SECRET' }
```

If those two `console.log`s behave as shown, the package is publish-ready.

---

## 4. Manual Publish (First Release or Hotfix)

Use this for your **very first** publish (so you can verify everything end-to-end), then switch to the automated flow.

```bash
# 1. Set the version manually for the first release
npm version 0.1.0 --no-git-tag-version

# 2. Build into dist/
npm run build

# 3. Publish from dist/ (the built package, not the source)
cd dist
npm publish --access public
```

> `--access public` is only required if your name is scoped (e.g. `@you/ngx-...`). For an unscoped name it's a no-op.

Verify:

```bash
npm view ngx-secure-memory-shield versions
# should list 0.1.0
```

### If something is wrong, deprecate (don't delete)

npm forbids unpublishing after 72 hours. To warn users:

```bash
npm deprecate ngx-secure-memory-shield@0.1.0 "Use 0.1.1 instead — see CHANGELOG"
```

---

## 5. Automated Release (`semantic-release`)

This is the default flow once you're past the first publish. Every push to `main` with a conventional commit cuts a release.

### 5.1 Create the npm automation token

1. https://www.npmjs.com/ → avatar → **Access Tokens** → **Generate New Token** → **Classic → Automation** (bypasses 2FA, required for CI).
2. Copy the token (`npm_...`).

### 5.2 Add it as a GitHub secret

GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:

- Name: `NPM_TOKEN`
- Value: the token from step 5.1

`GITHUB_TOKEN` is auto-provided by Actions — you don't need to add it.

### 5.3 Verify `.releaserc.json`

Already configured in [.releaserc.json](../.releaserc.json) to:
- analyze conventional commits,
- generate release notes,
- publish from `dist/` (`pkgRoot: dist`),
- create a GitHub Release.

### 5.4 Use conventional commits

| Commit prefix | Version bump |
| --- | --- |
| `fix:` | patch (0.1.0 → 0.1.1) |
| `feat:` | minor (0.1.0 → 0.2.0) |
| `feat!:` or footer `BREAKING CHANGE:` | major (0.1.0 → 1.0.0) |
| `chore:`, `docs:`, `refactor:`, `test:`, `style:` | no release |

Example:

```bash
git commit -m "feat: add AES-GCM obfuscation strategy"
git push origin main
```

The [release workflow](../.github/workflows/release.yml) runs, builds, and publishes automatically. Watch progress at `https://github.com/<you>/ngx-secure-memory-shield/actions`.

### 5.5 Dry-run before pushing (optional)

```bash
npx semantic-release --dry-run
```

Reports the next version + release notes without publishing.

---

## 6. Branching & Release Channels

| Branch | Purpose | npm dist-tag |
| --- | --- | --- |
| `main` | Stable releases | `latest` |
| `next` | Pre-release of the next major | `next` |
| `beta` | Public beta | `beta` |

To enable a beta channel, edit [.releaserc.json](../.releaserc.json):

```json
{
  "branches": [
    "main",
    { "name": "beta", "prerelease": true }
  ]
}
```

Then pushes to `beta` publish `1.2.0-beta.1`, installable with `npm i ngx-secure-memory-shield@beta`.

---

## 7. Post-Publish Checklist

After each release:

1. **Verify on npm:** https://www.npmjs.com/package/ngx-secure-memory-shield
2. **Verify the GitHub Release** has notes + the source tarball.
3. **Install in a clean scratch app** to confirm peer-dep resolution.
4. **Bump the StackBlitz demo** (if you publish one) to the new version.
5. **Tweet/post** the release (optional but useful for adoption).

---

## 8. Common Issues

| Symptom | Cause | Fix |
| --- | --- | --- |
| `npm publish` → `403 Forbidden` | Package name taken, or wrong account | `npm whoami`; pick a new name or join the org |
| `semantic-release` → `No GitHub token specified` | Missing `GITHUB_TOKEN` in the job | Add `permissions: contents: write` (already in [release.yml](../.github/workflows/release.yml)) |
| `semantic-release` → `EINVALIDNPMTOKEN` | Wrong token type | Use a **classic Automation** token (not "Read-only") |
| Consumer app: `Cannot find module 'ngx-secure-memory-shield'` | Peer deps not installed in consumer | `npm i @angular/core @angular/forms rxjs` |
| Consumer app build error about `OBFUSCATION_STRATEGY` | `provideSecureForms()` not registered | Add it to `bootstrapApplication(..., { providers: [provideSecureForms()] })` |
| ng-packagr warning about `tslib` | Already declared as `allowedNonPeerDependencies` — safe to ignore |

---

## 9. Distributing the Demo (Future)

The library publishes to npm; the demo is a separate concern.

- **StackBlitz template:** create an Angular project that installs `ngx-secure-memory-shield`, add a `Open in StackBlitz` button to the README pointing at the template URL.
- **GitHub Pages demo:** in a sibling repo, scaffold a standalone Angular app, depend on the published package, and set up a `pages.yml` workflow that builds and publishes to the `gh-pages` branch on every tag.

This is out of scope for the library repo itself per the current plan.

---

## 10. TL;DR

```bash
# First time
npm version 0.1.0 --no-git-tag-version
npm run build
(cd dist && npm publish --access public)

# Every release after that — just commit & push:
git commit -m "feat: new thing"
git push origin main
# semantic-release on CI handles the rest
```
