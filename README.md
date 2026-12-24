# ReleasePilot 🚀
A lightweight, offline project-readiness scanner for developers and indie game studios. No account, API key or dependencies for the browser app.

## Quick start
Open `index.html` in Chrome or Edge, select your project folder (or Try demo), and export a Markdown or JSON report. All analysis happens in your browser. Nothing is uploaded, executed or edited.

## Automation
With Node.js installed, run:
```sh
node cli.cjs /path/to/project
node cli.cjs /path/to/project --json > report.json
node cli.cjs /path/to/project --strict
node --test tests/*.test.cjs
```
Strict mode returns exit code 2 for high-priority findings. Use the CLI for large project trees; it skips generated directories before descending. The browser folder chooser may enumerate these folders before they can be skipped.
 
## What it checks
- Unity assets and adjacent .meta files, scene presence, editor version; Godot scenes
- .NET, Node, Python and static web project recognition
- README, license, ignore rules, common tests, CI configurations, Node lockfile
- Files at least 50 MiB, local environment files, heuristic possible hardcoded secrets
- Machine-readable and human-readable reports; secrets are never printed
- CI configuration presence does not mean a CI run passed. Tests are not executed in inspected projects.
 
## Scope
Read-only, maximum 20,000 source files and 2,000 text files no larger than 128 KiB. The score is a heuristic, not a certification. No dependency vulnerability audit, no Git index/history inspection, no toolchain build verification. Folder scans may include untracked files. High-priority results are candidates for manual review.

## Türkçe
`index.html` dosyasına çift tıkla. **Choose folder** ile proje klasörünü seç veya **Try demo** ile örneği aç. Çıkan raporu Markdown ya da JSON olarak indir. Program dosyalarını değiştirmez ve internete yüklemez.

## Development
`core.js` contains the shared analysis logic. The browser app embeds a copy so it works without a server; regenerate the embedded script when changing core. `cli.cjs` is the Node command line.
