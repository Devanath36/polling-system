# QUORUM - Document 1

# Software & Development Tools Installation Manual

## Quorum Live Polling System

**Document type:** Technical installation and configuration manual  
**Document status:** Complete environment inventory and reproducible setup guide  
**Prepared for:** College project report, technical review, project demonstration, and future system setup  
**Environment basis:** Verified Windows development environment described in this document

---

## Document Control

| Item | Value |
|---|---|
| Project | QUORUM - Live Polling System |
| Document | Document 1: Software & Development Tools Installation Manual |
| Target operating system | Microsoft Windows |
| Architecture | 64-bit |
| Primary development languages | Go, JavaScript/TypeScript |
| Primary databases/services | MongoDB Community Server, Memurai |
| Primary editor | Visual Studio Code |

> **Evidence policy:** This document distinguishes verified facts from reproducible installation procedures. A statement marked **Verified** is based on the supplied environment information or repository configuration. A statement marked **Reproducible procedure** is a general Windows installation procedure and may not reproduce the original installation history. No installation date, screenshot, password, secret, or unverified usage claim is invented.

---

## Table of Contents

1. [Purpose and Scope](#1-purpose-and-scope)
2. [Verified System Environment](#2-verified-system-environment)
3. [Evidence and Terminology](#3-evidence-and-terminology)
4. [Preparation and Safety](#4-preparation-and-safety)
5. [Core Development Tools](#5-core-development-tools)
   - 5.1 [Go](#51-go)
   - 5.2 [Node.js](#52-nodejs)
   - 5.3 [npm](#53-npm)
   - 5.4 [Python](#54-python)
   - 5.5 [Git](#55-git)
   - 5.6 [Visual Studio Code](#56-visual-studio-code)
   - 5.7 [Google Chrome](#57-google-chrome)
   - 5.8 [MSYS2](#58-msys2)
6. [Database and Backend Services](#6-database-and-backend-services)
   - 6.1 [MongoDB Community Server](#61-mongodb-community-server)
   - 6.2 [MongoDB Shell](#62-mongodb-shell)
   - 6.3 [Memurai Developer](#63-memurai-developer)
7. [Additional Installed Applications](#7-additional-installed-applications)
   - 7.1 [MongoDB Compass](#71-mongodb-compass)
   - 7.2 [Docker Desktop](#72-docker-desktop)
   - 7.3 [PostgreSQL](#73-postgresql)
   - 7.4 [pgAdmin 4](#74-pgadmin-4)
   - 7.5 [Eclipse Temurin JDK](#75-eclipse-temurin-jdk)
   - 7.6 [GitHub Desktop](#76-github-desktop)
   - 7.7 [GitHub Copilot](#77-github-copilot)
   - 7.8 [Antigravity](#78-antigravity)
   - 7.9 [Antigravity IDE](#79-antigravity-ide)
8. [Complete Installed Software Inventory](#8-complete-installed-software-inventory)
9. [Core Tools versus Additional Applications](#9-core-tools-versus-additional-applications)
10. [Verified Configuration Summary](#10-verified-configuration-summary)
11. [Troubleshooting Reference](#11-troubleshooting-reference)
12. [Overall Installation and Environment Readiness](#12-overall-installation-and-environment-readiness)
13. [Conclusion](#13-conclusion)
14. [Official References](#14-official-references)

---

# 1. Purpose and Scope

This manual documents the software and development tools used to understand, configure, run, and demonstrate the Quorum Live Polling System on Windows. It is intended to be sufficiently detailed for another developer to reproduce the essential setup, while avoiding claims about installation history that cannot be verified.

The document covers:

- core development tools;
- local database and Redis-compatible backend services;
- the primary editor and browser;
- additional applications present in the environment;
- project-specific configuration;
- verification commands and expected results;
- troubleshooting guidance;
- screenshots to capture later;
- official references.

The document does not create Documents 2-6 and does not replace the project's source code or runtime configuration.

---

# 2. Verified System Environment

The following values are supplied as verified environment facts.

| Component | Verified value |
|---|---|
| Operating system | Windows 10 Home Single Language |
| OS build | 28020 |
| Architecture | 64-bit |
| Go | 1.27.5 |
| Node.js | 24.22.3 |
| npm | 11.19.1 |
| Python | 3.13.14 |
| Git | 2.56.0.windows.1 |
| Visual Studio Code | 1.150.0 |
| Google Chrome | 158.0.8127.108 |
| MSYS2 | 20261120 |

> **Important:** The exact Windows build number is recorded as supplied. The manual does not infer a Windows release name or installation date from that number.

## 2.1 System Information Verification

Use Windows System Information or Settings to capture the environment for a project report.

```powershell
Get-ComputerInfo | Select-Object WindowsProductName, WindowsVersion, OsBuildNumber, OsArchitecture
```

The command may display additional system fields. The values in the table above are the authoritative supplied values.

### Figure 1: Windows system information

> **Screenshot placeholder:** Capture Windows Settings > System > About or `msinfo32.exe`, showing the Windows edition, OS build, and 64-bit architecture. Insert the actual screenshot here. Do not substitute a fabricated image.

---

# 3. Evidence and Terminology

## 3.1 Verified facts

Verified facts include:

- the software versions listed in Section 2;
- MongoDB service name, status, startup type, URI, and database name;
- Memurai service name, status, startup type, and port;
- backend health endpoint results;
- project configuration found in the repository.

## 3.2 Reproducible procedures

Procedures described as reproducible are general Windows setup instructions. They explain how to install or configure software but do not claim to document the exact original installer choices.

## 3.3 Usage status

The document uses three usage labels:

- **Confirmed used in Quorum:** supported by repository configuration or verified project activity.
- **Installed but use not verified:** present in the supplied inventory but not proven to be used for Quorum.
- **Not used for Quorum:** explicitly stated for Antigravity and Antigravity IDE.

---

# 4. Preparation and Safety

## 4.1 Use a standard project location

Use a short, stable path such as:

```text
C:\Users\<username>\polling system
```

Avoid paths containing unusual characters when reproducing build tools. The repository may already exist at a different location.

## 4.2 Use PowerShell

The examples use Windows PowerShell. Open PowerShell by pressing **Windows**, typing **PowerShell**, and selecting **Windows PowerShell** or **Terminal**.

## 4.3 Protect credentials

Never place real database passwords, JWT secrets, access tokens, or API keys in screenshots, documentation, source control, or the examples below.

Use environment variables or a local `.env` file that is excluded from source control. A placeholder such as `<db_password>` is not a real credential.

## 4.4 Confirm administrative privileges

Service installation and some system PATH changes require Administrator privileges. Run the installer as Administrator only when the installer requests elevation.

## 4.5 Record evidence without secrets

For project reports:

- capture version commands;
- capture service status;
- capture successful database ping;
- capture health endpoint results;
- redact usernames, passwords, tokens, and private hostnames.

---

# 5. Core Development Tools

## 5.1 Go

### 5.1.1 Introduction

Go is a compiled, strongly typed programming language developed for reliable server-side software. Quorum uses Go for its backend API, MongoDB access, Redis-compatible access, authentication, vote processing, and real-time WebSocket hub.

### 5.1.2 Purpose and importance

Go provides:

- fast compilation;
- native concurrency support;
- static binaries;
- a standard module system;
- strong support for network services.

### 5.1.3 Role in the Quorum project

**Confirmed used in Quorum.** The repository contains a Go module at `backend/go.mod`, and the backend entry point is `backend/main.go`. The backend uses Gin, MongoDB's Go driver, go-redis, gorilla/websocket, and JWT libraries.

### 5.1.4 System requirements

The verified environment uses:

- Windows 10 Home Single Language;
- 64-bit architecture;
- Go 1.27.5.

For a reproducible installation, select the Windows 64-bit MSI installer from the official Go downloads page.

### 5.1.5 Official website

- [Go official website](https://go.dev/)
- [Official Go downloads](https://go.dev/dl/)

### 5.1.6 Official download page

Use the official Go download page:

- https://go.dev/dl/

The supplied environment identifies `go1.27.5.windows-amd64.msi` as the applicable Windows 64-bit installer.

### 5.1.7 Selecting the correct Windows version

Select:

- Operating system: **Microsoft Windows**
- Architecture: **x86-64 / AMD64**
- Package: **MSI installer**

Do not select the 32-bit package for the verified 64-bit environment.

### 5.1.8 Detailed installation procedure

The following is a reproducible procedure when the original installer choices are unavailable.

1. Open https://go.dev/dl/.
2. Download `go1.27.5.windows-amd64.msi`.
3. Verify the download name and architecture.
4. Run the MSI installer.
5. Accept the license agreement.
6. Keep the default installation directory unless an organization requires a custom location.
7. Complete the installer.
8. Open a new PowerShell window so PATH changes are loaded.
9. Run `go version`.

### 5.1.9 Installation options and configuration

The standard MSI installer normally configures:

- the Go installation directory;
- the `go` command on PATH;
- the standard toolchain.

The usual default installation directory is:

```text
C:\Program Files\Go
```

Do not assume that this directory was the original choice unless confirmed by the local system.

### 5.1.10 Environment variables and PATH

Go normally uses:

- `GOROOT`: the Go toolchain installation directory;
- `GOPATH`: the module/cache workspace;
- `PATH`: includes the Go `bin` directory.

Modern module-based development usually does not require manually setting `GOPATH`. The Go installer generally adds the executable directory to PATH.

Check the effective values:

```powershell
go env GOROOT
go env GOPATH
$env:Path -split ';'
```

If `go` is not recognized, reopen PowerShell and verify that the Go `bin` directory is present on PATH.

### 5.1.11 Initial setup

Create or open the Quorum repository:

```powershell
cd "C:\Users\<username>\polling system"
```

For the backend:

```powershell
cd backend
go env
go mod download
```

`go mod download` retrieves module dependencies declared by `backend/go.mod`.

### 5.1.12 Project-specific configuration

The backend loads environment values from `backend/.env` in development. The verified local values include:

```text
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB_NAME=quorum
PORT=8080
```

Do not copy a real JWT secret or database password into this manual.

### 5.1.13 Commands used during development

From `backend`:

```powershell
go test ./...
go test -v ./internal/realtime/...
go test -count=20 ./internal/realtime/...
go run .
go build .
```

The backend health endpoint is:

```text
http://localhost:8080/api/health
```

### 5.1.14 Version verification

```powershell
go version
go env GOOS GOARCH
```

### 5.1.15 Expected terminal output

The supplied verified version is:

```text
go version go1.27.5 windows/amd64
```

The exact `go env` output can vary with installation location and architecture.

### 5.1.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| `go` is not recognized | Open a new PowerShell window; verify Go is on PATH; reinstall with the MSI if needed |
| Module download fails | Check internet/proxy settings and the Go module proxy |
| `go env GOROOT` is empty | Reinstall or repair the Go installation |
| `go run .` cannot find `main.go` | Confirm the current directory is `backend` |
| Backend cannot connect to MongoDB | Confirm MongoDB is Running and the URI is `mongodb://127.0.0.1:27017` |

### 5.1.17 Advantages

- strong support for backend services;
- clear module management;
- fast test and build cycles;
- concurrency primitives suitable for realtime hubs;
- cross-platform toolchain.

### 5.1.18 Conclusion

Go 1.27.5 is a confirmed Quorum development tool. It is required for the backend module and should be verified in a fresh PowerShell session before running tests or the server.

---

## 5.2 Node.js

### 5.2.1 Introduction

Node.js is a JavaScript runtime for server-side and command-line applications. Quorum uses Node.js for the frontend development server and Node-based project tooling.

### 5.2.2 Purpose and importance

Node.js provides the runtime used by npm, TypeScript execution tools, Vite, and the project development scripts.

### 5.2.3 Role in the Quorum project

**Confirmed used in Quorum.** The root `package.json` defines `npm run dev`, `npm run build`, `npm run lint`, and test scripts. The project is configured as an ES module.

### 5.2.4 System requirements

The verified environment uses Node.js 24.22.3 on 64-bit Windows.

### 5.2.5 Official website

- [Node.js official website](https://nodejs.org/)
- [Node.js download page](https://nodejs.org/en/download)

### 5.2.6 Official download page

Use the official Windows installer from:

- https://nodejs.org/en/download

### 5.2.7 Selecting the correct Windows version

Select:

- Windows;
- 64-bit;
- the Windows Installer (`.msi`) for a system-wide installation.

Use the verified Node.js version 24.22.3 when reproducing the supplied environment.

### 5.2.8 Detailed installation procedure

1. Open the official Node.js download page.
2. Download the Windows 64-bit installer.
3. Run the installer.
4. Accept the license agreement.
5. Keep the default installation directory unless organizational policy requires otherwise.
6. Enable the option to add Node.js to PATH if presented.
7. Complete the installer.
8. Open a new PowerShell window.
9. Run `node --version` and `npm --version`.

### 5.2.9 Installation options and configuration

The standard Node.js installer normally:

- installs the Node.js runtime;
- installs npm;
- adds Node.js to PATH;
- adds the Node.js executable directory.

The installer may offer optional tools for native modules. Those optional tools are not required by the verified Quorum configuration.

### 5.2.10 Environment variables and PATH

Check Node.js and npm:

```powershell
node --version
npm --version
where.exe node
where.exe npm
```

If `node` is not recognized, reopen PowerShell and verify the Node.js installation directory is on PATH.

### 5.2.11 Initial setup

From the project root:

```powershell
cd "C:\Users\<username>\polling system"
npm install
```

This installs dependencies declared in `package.json` and creates or updates `package-lock.json`.

### 5.2.12 Project-specific configuration

The project uses:

- `npm run dev` for the development server;
- `npm run build` for Vite production build;
- `npm run lint` for TypeScript checking;
- `npm test` for the test scripts.

The root `package.json` is ES-module based (`"type": "module"`).

### 5.2.13 Commands used during development

```powershell
npm install
npm run dev
npm run build
npm run lint
npm test
```

### 5.2.14 Version verification

```powershell
node --version
npm --version
```

### 5.2.15 Expected terminal output

```text
v24.22.3
11.19.1
```

The first line is Node.js; the second is npm.

### 5.2.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| `node` is not recognized | Open a new shell and verify PATH |
| npm peer conflict | Update the conflicting dependency to a compatible version; do not use `--force` as the first fix |
| `npm install` reports incomplete package files | Remove only the affected package directory or reinstall dependencies, then verify |
| Port 3000 is occupied | Stop the process using the port or configure another frontend port |
| Vite/esbuild peer mismatch | Ensure the installed esbuild version satisfies Vite's peer requirement |

### 5.2.17 Advantages

- large JavaScript package ecosystem;
- unified npm workflow;
- supports Vite and TypeScript tooling;
- enables a single development command for the frontend.

### 5.2.18 Conclusion

Node.js 24.22.3 is confirmed used by the Quorum frontend/tooling workflow. npm is part of the Node.js installation and is also documented separately below.

---

## 5.3 npm

### 5.3.1 Introduction

npm is the Node.js package manager used to install, update, and execute project dependencies.

### 5.3.2 Purpose and importance

npm reads `package.json`, resolves dependencies, creates `package-lock.json`, and runs package scripts.

### 5.3.3 Role in the Quorum project

**Confirmed used in Quorum.** The project uses npm to install dependencies and run frontend scripts.

### 5.3.4 System requirements

The verified environment uses npm 11.19.1 with Node.js 24.22.3.

### 5.3.5 Official website

- [npm documentation](https://docs.npmjs.com/)
- [Node.js download page](https://nodejs.org/en/download)

### 5.3.6 Official download page

npm is distributed with Node.js. Use the official Node.js download page rather than installing an unrelated standalone runtime.

### 5.3.7 Selecting the correct Windows version

Use the npm version bundled with the selected Node.js installation, then verify the exact version.

### 5.3.8 Detailed installation procedure

1. Install Node.js using the official Windows installer.
2. Open a new PowerShell window.
3. Run `npm --version`.
4. If npm is missing, repair the Node.js installation.

### 5.3.9 Installation options and configuration

The standard Node.js installer installs npm. Avoid changing npm's global prefix unless required by organization policy.

### 5.3.10 Environment variables and PATH

The npm executable is normally available after Node.js installation. Verify:

```powershell
where.exe npm
npm config get prefix
```

### 5.3.11 Initial setup

At the project root:

```powershell
npm install
```

For a clean reproducible install from a lockfile:

```powershell
npm ci
```

Use `npm ci` only when the lockfile is expected to be authoritative and no dependency changes are planned.

### 5.3.12 Project-specific configuration

The root `package.json` defines project scripts and dependency versions. The lockfile records the resolved dependency graph.

### 5.3.13 Commands used during development

```powershell
npm install mongodb
npm run dev
npm run build
npm run lint
npm test
```

### 5.3.14 Version verification

```powershell
npm --version
npm config get registry
```

### 5.3.15 Expected terminal output

```text
11.19.1
https://registry.npmjs.org/
```

The registry value can differ if the organization uses a private registry.

### 5.3.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| `ERESOLVE` peer conflict | Inspect the dependency versions and update the incompatible peer; avoid `--force` |
| npm command missing | Repair Node.js installation |
| Lockfile mismatch | Run `npm install` intentionally, then review the lockfile changes |
| Permission error for global packages | Avoid global installs when project-local packages are sufficient |

### 5.3.17 Advantages

- project-local dependency management;
- lockfile-based reproducibility;
- script execution;
- broad package ecosystem.

### 5.3.18 Conclusion

npm 11.19.1 is the package manager used for Quorum's Node.js dependencies and scripts.

---

## 5.4 Python

### 5.4.1 Introduction

Python is a general-purpose programming language used for scripting, automation, tooling, and development support.

### 5.4.2 Purpose and importance

Python can support package management, automation, documentation checks, and utility scripts.

### 5.4.3 Role in the Quorum project

**Installed; project use not verified.** The supplied environment confirms Python 3.13.14, but the repository does not demonstrate a required Python runtime for the primary Quorum frontend or Go backend.

### 5.4.4 System requirements

The verified environment uses Python 3.13.14 on 64-bit Windows.

### 5.4.5 Official website

- [Python official website](https://www.python.org/)
- [Python Windows downloads](https://www.python.org/downloads/windows/)

### 5.4.6 Official download page

Use:

- https://www.python.org/downloads/windows/

### 5.4.7 Selecting the correct Windows version

Select a 64-bit Windows installer for Python 3.13.14.

### 5.4.8 Detailed installation procedure

1. Open the official Windows downloads page.
2. Download the 64-bit installer for Python 3.13.14.
3. Run the installer.
4. Select **Add python.exe to PATH** if the option is displayed.
5. Choose **Install Now** or a customized installation.
6. Complete the installer.
7. Open a new PowerShell window.
8. Run `python --version`.

### 5.4.9 Installation options and configuration

Recommended options:

- install launcher for all users when appropriate;
- add Python to PATH;
- install pip;
- install documentation and standard library components.

Do not enable an unnecessary global package environment.

### 5.4.10 Environment variables and PATH

Verify:

```powershell
where.exe python
python --version
python -m pip --version
```

If `python` is not recognized, use the Python launcher:

```powershell
py --version
```

### 5.4.11 Initial setup

Use a virtual environment for Python projects:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
```

This virtual-environment procedure is general and is not a verified Quorum requirement.

### 5.4.12 Project-specific configuration

No Python dependency manifest or Python runtime requirement has been verified for Quorum.

### 5.4.13 Commands used during development

No Python command is verified as required by Quorum. The version check is:

```powershell
python --version
```

### 5.4.14 Version verification

```powershell
python --version
py --list
```

### 5.4.15 Expected terminal output

```text
Python 3.13.14
```

### 5.4.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| `python` is not recognized | Use `py`, or repair PATH |
| Microsoft Store opens instead | Disable Store app aliases or repair Python installation |
| pip missing | Run `python -m ensurepip --upgrade` |
| Wrong Python version | Use `py -3.13` or verify PATH order |

### 5.4.17 Advantages

- useful scripting and automation;
- broad package ecosystem;
- standard virtual environments.

### 5.4.18 Conclusion

Python 3.13.14 is verified in the environment, but its use in Quorum development is not established by the repository.

---

## 5.5 Git

### 5.5.1 Introduction

Git is a distributed version-control system used to track source changes and collaborate.

### 5.5.2 Purpose and importance

Git provides branches, commits, diffs, tags, history, and remote synchronization.

### 5.5.3 Role in the Quorum project

**Confirmed used in Quorum.** The project is a Git repository and uses source control through VS Code and command-line Git.

### 5.5.4 System requirements

The verified environment uses Git 2.56.0.windows.1 on 64-bit Windows.

### 5.5.5 Official website

- [Git official website](https://git-scm.com/)
- [Git for Windows download](https://git-scm.com/download/win)

### 5.5.6 Official download page

Use:

- https://git-scm.com/download/win

### 5.5.7 Selecting the correct Windows version

Select the 64-bit Git for Windows installer.

### 5.5.8 Detailed installation procedure

1. Open the official Git for Windows download page.
2. Download the 64-bit installer.
3. Run the installer.
4. Accept the license.
5. Keep the default destination unless required otherwise.
6. Select components, including Git Bash, if desired.
7. Choose the default editor.
8. Choose the default branch name or retain the installer default.
9. Select Git from the command line and third-party software.
10. Choose the OpenSSL HTTPS transport or an organization-approved transport.
11. Complete the installer.
12. Open a new PowerShell window.
13. Run `git --version`.

### 5.5.9 Installation options and configuration

Useful initial configuration:

```powershell
git config --global user.name "<Your Name>"
git config --global user.email "<Your Email>"
git config --global init.defaultBranch main
```

Use the same identity configured for the project or organization.

### 5.5.10 Environment variables and PATH

Verify Git:

```powershell
where.exe git
git --version
git config --global --list
```

### 5.5.11 Initial setup

Open the repository:

```powershell
cd "C:\Users\<username>\polling system"
git status
git branch --show-current
```

### 5.5.12 Project-specific configuration

No specific Git remote or branch is documented in this manual because it was not supplied.

### 5.5.13 Commands used during development

```powershell
git status
git diff
git add <file>
git commit -m "<message>"
git log --oneline
git branch
```

Do not commit secrets or generated environment files.

### 5.5.14 Version verification

```powershell
git --version
git --exec-path
```

### 5.5.15 Expected terminal output

```text
git version 2.56.0.windows.1
```

### 5.5.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| `git` is not recognized | Reopen PowerShell and verify PATH |
| SSL verification failure | Check proxy, certificate, and Git HTTPS configuration |
| Line-ending changes | Review `core.autocrlf` and repository attributes |
| Authentication failure | Use the organization's approved credential mechanism |

### 5.5.17 Advantages

- distributed history;
- reliable change tracking;
- branch-based development;
- integration with VS Code and GitHub.

### 5.5.18 Conclusion

Git 2.56.0.windows.1 is confirmed used for Quorum source control.

---

## 5.6 Visual Studio Code

### 5.6.1 Introduction

Visual Studio Code is a lightweight source-code editor with integrated terminals, debugging, source control, extensions, and workspace management.

### 5.6.2 Purpose and importance

VS Code provides the primary interface for editing Quorum source, running terminal commands, viewing diffs, and managing extensions.

### 5.6.3 Role in the Quorum project

**Confirmed used in Quorum.** VS Code is the verified editor for the project environment.

### 5.6.4 System requirements

The verified environment uses VS Code 1.150.0 on 64-bit Windows 10.

### 5.6.5 Official website

- [Visual Studio Code](https://code.visualstudio.com/)
- [VS Code downloads](https://code.visualstudio.com/Download)

### 5.6.6 Official download page

Use:

- https://code.visualstudio.com/Download

### 5.6.7 Selecting the correct Windows version

Select the Windows 64-bit User Installer or System Installer according to permissions:

- **User Installer:** installs for the current Windows user;
- **System Installer:** installs for all users and requires appropriate privileges.

The supplied environment does not identify which installer was used.

### 5.6.8 Detailed installation procedure

1. Open the VS Code download page.
2. Download the Windows 64-bit installer.
3. Run the installer.
4. Accept the license agreement.
5. Choose the installation directory.
6. Select **Add to PATH**.
7. Optionally select **Register Code as an editor for supported file types**.
8. Optionally select **Add Open with Code action to Windows Explorer file context menu**.
9. Optionally select **Add Open with Code action to Windows Explorer directory context menu**.
10. Complete the installer.
11. Launch VS Code.
12. Open the Quorum project folder.

### 5.6.9 Installation directory

The default user installation is commonly under:

```text
C:\Users\<username>\AppData\Local\Programs\Microsoft VS Code
```

The exact directory was not supplied and must not be assumed.

### 5.6.10 PATH and context-menu options

Recommended options:

- **Add to PATH**
- **Open with Code** for files
- **Open with Code** for directories

The `code` command enables opening folders from PowerShell:

```powershell
code "C:\Users\<username>\polling system"
```

### 5.6.11 First launch

On first launch:

1. choose a theme;
2. review the Welcome page;
3. trust the workspace only if the repository is trusted;
4. open the project folder;
5. confirm the Explorer shows the repository structure.

### 5.6.12 Opening the Quorum project

From PowerShell:

```powershell
cd "C:\Users\<username>\polling system"
code .
```

Or use **File > Open Folder** and select the project directory.

### 5.6.13 Explorer, editor, terminal, and source control

- **Explorer:** browse files and folders.
- **Editor:** edit source files and view diffs.
- **Terminal:** open an integrated PowerShell terminal.
- **Source Control:** review changes, stage files, and create commits.
- **Extensions:** install and manage extensions.

Open the integrated terminal with **Terminal > New Terminal**.

### 5.6.14 Integrated PowerShell terminal

VS Code may open PowerShell as the default terminal. Confirm:

```powershell
Get-Location
$PSVersionTable.PSVersion
```

Use separate terminals for frontend and backend processes.

### 5.6.15 Extension installation and management

Open **View > Extensions** or press `Ctrl+Shift+X`.

Install extensions only when needed. Verify installed extensions:

```powershell
code --list-extensions --show-versions
```

Do not claim that a specific extension was used unless the project evidence confirms it.

### 5.6.16 Running frontend and backend commands

Frontend terminal:

```powershell
cd "C:\Users\<username>\polling system"
npm install
npm run dev
```

Backend terminal:

```powershell
cd "C:\Users\<username>\polling system\backend"
go mod download
go run .
```

Use separate terminals because both servers remain active.

### 5.6.17 Actual verified VS Code version

```powershell
code --version
```

Verified version:

```text
1.150.0
```

The commit hash and architecture lines were not supplied and are intentionally omitted.

### 5.6.18 Useful screenshots to capture

- VS Code installation selection and PATH options;
- VS Code first launch;
- Quorum project opened in Explorer;
- integrated PowerShell terminal;
- Source Control view;
- Extensions view;
- frontend and backend terminals.

### Figure 6: VS Code installation and interface

> **Screenshot placeholder:** Capture VS Code with the Quorum project open, showing the Explorer and editor.

### Figure 7: VS Code integrated terminal

> **Screenshot placeholder:** Capture the integrated PowerShell terminal with the project directory visible.

### 5.6.19 Troubleshooting

| Problem | Resolution |
|---|---|
| `code` is not recognized | Reopen PowerShell or add VS Code to PATH |
| Workspace is untrusted | Review the repository and trust it only when appropriate |
| Terminal opens wrong shell | Select **Terminal: Select Default Profile** |
| Extension does not load | Disable/re-enable the extension and inspect the Extension Host log |
| Port already in use | Stop the process using the port or choose another port |

### 5.6.20 Conclusion

VS Code 1.150.0 is the verified editor. It provides the integrated environment for editing, terminal commands, source control, and extension management.

---

## 5.7 Google Chrome

### 5.7.1 Introduction

Google Chrome is a Chromium-based web browser used to access the Quorum frontend and inspect browser behavior.

### 5.7.2 Purpose and importance

Chrome supports application testing, browser developer tools, network inspection, console logs, and responsive-layout review.

### 5.7.3 Role in the Quorum project

**Confirmed used in Quorum development environment.** The supplied environment verifies Chrome 158.0.8127.108.

### 5.7.4 System requirements

The verified environment uses Chrome 158.0.8127.108 on 64-bit Windows 10.

### 5.7.5 Official website

- [Google Chrome](https://www.google.com/chrome/)

### 5.7.6 Official download page

Use:

- https://www.google.com/chrome/

### 5.7.7 Selecting the correct Windows version

Select the Windows 64-bit installer where available.

### 5.7.8 Detailed installation procedure

1. Open the official Chrome download page.
2. Download the Windows installer.
3. Run the installer.
4. Approve elevation if requested.
5. Complete the installation.
6. Launch Chrome.
7. Open `http://localhost:3000` after starting the frontend.

### 5.7.9 Installation options and configuration

Configure:

- default browser if desired;
- sync only when appropriate;
- developer tools;
- browser privacy settings.

Do not enter production credentials in a shared browser profile.

### 5.7.10 Environment variables and PATH

Chrome normally does not require a user-defined PATH entry. Browser installation is not a command-line build dependency.

### 5.7.11 Initial setup

Open Chrome Developer Tools with `F12` or `Ctrl+Shift+I`.

Use:

- **Elements** for layout;
- **Console** for runtime errors;
- **Network** for API requests;
- **Application** for browser storage.

### 5.7.12 Project-specific configuration

The frontend development URL is normally:

```text
http://localhost:3000
```

The backend API is normally:

```text
http://localhost:8080/api
```

### 5.7.13 Commands used during development

Chrome does not require a command for normal use. Optional command-line launch:

```powershell
Start-Process "chrome.exe" "http://localhost:3000"
```

### 5.7.14 Version verification

Open `chrome://version` and verify the browser version.

### 5.7.15 Expected terminal output

The supplied browser version is:

```text
158.0.8127.108
```

### 5.7.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| Frontend does not load | Confirm `npm run dev` is running and the URL is correct |
| CORS error | Check allowed origins and backend configuration |
| Stale UI | Hard refresh or clear site data |
| WebSocket failure | Confirm backend is Running and the WebSocket URL is correct |

### 5.7.17 Advantages

- mature developer tools;
- broad web-platform support;
- network and console inspection;
- responsive device simulation.

### 5.7.18 Conclusion

Chrome 158.0.8127.108 is the verified browser used for Quorum web testing.

---

## 5.8 MSYS2

### 5.8.1 Introduction

MSYS2 provides a Unix-like build environment and package management for Windows software development.

### 5.8.2 Purpose and importance

MSYS2 supplies terminal tools, package management, compilers, and libraries for native Windows build workflows.

### 5.8.3 Role in the Quorum project

**Installed; project use not verified.** The environment confirms MSYS2 20261120, but the repository does not establish that MSYS2 is required by the primary Quorum commands.

### 5.8.4 System requirements

The verified environment uses MSYS2 20261120 on 64-bit Windows 10.

### 5.8.5 Official website

- [MSYS2 official website](https://www.msys2.org/)
- [MSYS2 installer guide](https://www.msys2.org/docs/installer/)

### 5.8.6 Official download page

Use the official MSYS2 website and installer release:

- https://www.msys2.org/

### 5.8.7 Selecting the correct Windows version

Select the x86-64 installer for the verified 64-bit environment.

### 5.8.8 Detailed installation procedure

1. Open the official MSYS2 website.
2. Download the x86-64 installer.
3. Run the installer.
4. Choose an installation directory.
5. Complete the installation.
6. Launch **MSYS2 UCRT64** or the appropriate shell.
7. Update package databases:

```bash
pacman -Syu
```

8. Close and reopen the shell if pacman requests it.
9. Run `pacman -Syu` again if prompted.

### 5.8.9 Installation options and configuration

Keep the default installation directory unless policy requires otherwise. Use the shell that matches the compiler environment required by a specific build.

### 5.8.10 Environment variables and PATH

MSYS2 environments manage PATH internally. Avoid adding every MSYS2 directory to Windows PATH because that can cause tool conflicts.

### 5.8.11 Initial setup

```bash
pacman -Syu
pacman -S mingw-w64-ucrt-x86_64-gcc
```

The GCC package is a general example and is not a verified Quorum requirement.

### 5.8.12 Project-specific configuration

No verified Quorum command requires MSYS2.

### 5.8.13 Commands used during development

No MSYS2 command is verified as used by Quorum.

### 5.8.14 Version verification

The supplied version is 20261120. In an MSYS2 shell:

```bash
uname -a
pacman --version
```

### 5.8.15 Expected terminal output

The exact output depends on the shell and package state. The supplied installer version is:

```text
20261120
```

### 5.8.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| pacman update fails | Close all MSYS2 shells and run the update again |
| Wrong shell environment | Select UCRT64 or the required MSYS2 shell |
| Windows PATH conflicts | Avoid adding MSYS2 directories globally |
| Package not found | Refresh package databases with `pacman -Syu` |

### 5.8.17 Advantages

- package management for Windows build tools;
- Unix-like shell utilities;
- compiler and library environments.

### 5.8.18 Conclusion

MSYS2 20261120 is present in the environment, but its use for Quorum is not verified.

---

# 6. Database and Backend Services

## 6.1 MongoDB Community Server

### 6.1.1 Introduction

MongoDB Community Server is the local document database used by Quorum for persistent application data.

### 6.1.2 Purpose and importance

MongoDB stores Quorum polls, users, votes, and related application records. The backend performs a MongoDB ping as part of its health check.

### 6.1.3 Role in the Quorum project

**Confirmed used in Quorum.** The verified local configuration uses:

```text
MongoDB URI: mongodb://127.0.0.1:27017
Database name: quorum
```

### 6.1.4 System requirements

The verified environment uses MongoDB Community Server 9.0.9 on 64-bit Windows 10.

### 6.1.5 Official website

- [MongoDB official website](https://www.mongodb.com/)
- [MongoDB Community Server download](https://www.mongodb.com/try/download/community)

### 6.1.6 Official download page

Use:

- https://www.mongodb.com/try/download/community

### 6.1.7 Selecting the correct Windows version

Select:

- MongoDB Community Server;
- Version 9.0.9;
- Platform: Windows;
- Package: MSI;
- Architecture: x64.

### 6.1.8 Detailed installation procedure

1. Open the MongoDB Community Server download page.
2. Select **Version 9.0.9**.
3. Select **Windows x64**.
4. Download the MSI installer.
5. Run the installer.
6. Choose **Complete** installation unless a custom directory is required.
7. Select **Install MongoDB as a Service**.
8. Keep the service name **MongoDB**.
9. Set the startup type to **Automatic**.
10. Accept the default data and log directories unless policy requires otherwise.
11. Complete the installer.
12. Verify the service in Windows Services or PowerShell.

### 6.1.9 Installation options and configuration

Verified service configuration:

| Setting | Verified value |
|---|---|
| Service name | MongoDB |
| Status | Running |
| Startup type | Automatic |

The standard local database URI is:

```text
mongodb://127.0.0.1:27017
```

### 6.1.10 Environment variables and PATH

MongoDB Server does not require a user environment variable for the local URI. The backend receives the URI through `MONGODB_URI`.

The server's executable directory may be added to PATH, but the verified mongosh directory is documented separately.

### 6.1.11 Initial setup

Verify the service:

```powershell
Get-Service MongoDB
```

Expected status:

```text
Status   Name               DisplayName
------   ----               -----------
Running  MongoDB            MongoDB
```

The exact display name formatting may vary.

### 6.1.12 Project-specific configuration

The Quorum backend uses:

```text
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB_NAME=quorum
```

Do not place a real password in a local screenshot.

### 6.1.13 Commands used during development

```powershell
Get-Service MongoDB
Start-Service MongoDB
Stop-Service MongoDB
Restart-Service MongoDB
```

Use Administrator PowerShell for service control.

### 6.1.14 Version verification

The supplied server version is MongoDB Community Server 9.0.9. Verify the service and database ping using MongoDB Shell.

### 6.1.15 Expected terminal output

Service status:

```text
Running
```

MongoDB ping:

```text
{ ok: 1 }
```

### 6.1.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| Service is stopped | Start MongoDB from Administrator PowerShell |
| Port 27017 unavailable | Check for another process and Windows firewall rules |
| Backend cannot connect | Verify URI, database name, and service status |
| Service cannot start | Review MongoDB log files and data directory permissions |
| Authentication failure | Use the approved local or Atlas credentials; never expose them |

### 6.1.17 Advantages

- local document database;
- flexible JSON-like documents;
- easy development setup;
- native support for Quorum's MongoDB Go driver.

### 6.1.18 Conclusion

MongoDB Community Server 9.0.9 is confirmed used by Quorum. The MongoDB service is Running, uses Automatic startup, and serves the verified local URI.

### Figure 8: MongoDB installation

> **Screenshot placeholder:** Capture the MongoDB installer screen showing Community Server 9.0.9 and Windows x64 selection.

### Figure 9: MongoDB service status

> **Screenshot placeholder:** Capture `Get-Service MongoDB` showing `Running` and Automatic startup.

---

## 6.2 MongoDB Shell

### 6.2.1 Introduction

MongoDB Shell (`mongosh`) is the command-line interface for connecting to MongoDB, querying collections, and running administrative commands.

### 6.2.2 Purpose and importance

`mongosh` provides direct verification of database connectivity and supports database inspection.

### 6.2.3 Role in the Quorum project

**Confirmed used for database verification.** The supplied environment confirms MongoDB Shell 2.14.4 and the successful ping result `{ ok: 1 }`.

### 6.2.4 System requirements

The verified environment uses MongoDB Shell 2.14.4 on 64-bit Windows 10.

### 6.2.5 Official website

- [MongoDB Shell](https://www.mongodb.com/products/tools/shell)
- [MongoDB Shell download](https://www.mongodb.com/try/download/shell)

### 6.2.6 Official download page

Use:

- https://www.mongodb.com/try/download/shell

### 6.2.7 Selecting the correct Windows version

Select:

- MongoDB Shell 2.14.4;
- Windows x64;
- MSI or ZIP according to preference.

### 6.2.8 Detailed installation procedure

1. Open the MongoDB Shell download page.
2. Select version 2.14.4.
3. Select Windows x64.
4. Download the installer or archive.
5. Run the MSI installer or extract the archive.
6. Complete the installation.
7. Open a new PowerShell window.
8. Run `mongosh --version`.

### 6.2.9 Installation options and configuration

The verified installation directory is:

```text
C:\Program Files\MongoDB\mongosh-2.14.4-win32-x64\bin
```

The directory may be added to PATH for convenient command access.

### 6.2.10 Environment variables and PATH

To run `mongosh` from any directory, add:

```text
C:\Program Files\MongoDB\mongosh-2.14.4-win32-x64\bin
```

to the user or system PATH.

Open a new PowerShell window after changing PATH.

### 6.2.11 Initial setup

Connect to the local server:

```powershell
mongosh "mongodb://127.0.0.1:27017"
```

If `mongosh` is not on PATH:

```powershell
& "C:\Program Files\MongoDB\mongosh-2.14.4-win32-x64\bin\mongosh.exe" "mongodb://127.0.0.1:27017"
```

### 6.2.12 Project-specific configuration

Use the `quorum` database:

```javascript
use quorum
db.getName()
```

### 6.2.13 Commands used during development

Inside `mongosh`:

```javascript
db.adminCommand({ ping: 1 })
db.getMongo()
db.getName()
show dbs
show collections
```

### 6.2.14 Version verification

```powershell
mongosh --version
```

### 6.2.15 Expected terminal output

The supplied shell version is:

```text
2.14.4
```

Successful ping:

```text
{ ok: 1 }
```

The ping result demonstrates that the MongoDB server accepted the connection and responded.

### 6.2.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| `mongosh` not recognized | Add the verified bin directory to PATH |
| Connection refused | Start MongoDB and verify port 27017 |
| Authentication required | Use the approved credentials |
| Wrong database | Run `use quorum` |

### 6.2.17 Advantages

- direct database connectivity testing;
- interactive JavaScript shell;
- administrative commands;
- collection inspection.

### 6.2.18 Conclusion

MongoDB Shell 2.14.4 is verified and its installation directory is documented. The successful `{ ok: 1 }` ping confirms local database connectivity.

### Figure 10: MongoDB Shell connection

> **Screenshot placeholder:** Capture `mongosh "mongodb://127.0.0.1:27017"` connected to the local server.

### Figure 11: MongoDB ping verification

> **Screenshot placeholder:** Capture `db.adminCommand({ ping: 1 })` returning `{ ok: 1 }`.

---

## 6.3 Memurai Developer

### 6.3.1 Introduction

Memurai Developer is a Windows-native Redis-compatible in-memory data store.

### 6.3.2 Purpose and importance

Memurai provides Redis-compatible behavior on Windows, including key/value operations and Pub/Sub support.

### 6.3.3 Role in the Quorum project

**Confirmed used in Quorum.** The Go backend uses Redis-compatible connectivity on localhost port 6379. Memurai supplies that local service.

### 6.3.4 System requirements

The verified environment uses Memurai Developer 4.3.2 on 64-bit Windows 10.

### 6.3.5 Official website

- [Memurai official website](https://www.memurai.com/)
- [Memurai download page](https://www.memurai.com/get-memurai)

### 6.3.6 Official download page

Use:

- https://www.memurai.com/get-memurai

### 6.3.7 Selecting the correct Windows version

Select the Windows Developer Edition suitable for development and testing.

### 6.3.8 Detailed installation procedure

1. Open the official Memurai download page.
2. Select the Windows Developer Edition.
3. Download the installer.
4. Run the installer.
5. Approve elevation if requested.
6. Select the service installation option.
7. Configure port 6379.
8. Set the service startup type to Automatic.
9. Complete the installation.
10. Verify the service.

### 6.3.9 Installation options and configuration

Verified configuration:

| Setting | Verified value |
|---|---|
| Version | 4.3.2 |
| Service name | Memurai |
| Status | Running |
| Startup type | Automatic |
| Port | 6379 |

### 6.3.10 Environment variables and PATH

The Go backend uses Redis-compatible settings. A local fallback can be:

```text
REDIS_ADDR=127.0.0.1:6379
REDIS_DB=0
REDIS_TLS=false
```

Do not set `REDIS_URL` and fallback fields simultaneously unless intentionally testing precedence.

### 6.3.11 Initial setup

Verify service:

```powershell
Get-Service Memurai
```

Verify port:

```powershell
Test-NetConnection 127.0.0.1 -Port 6379
```

### 6.3.12 Project-specific configuration

The backend can use `REDIS_ADDR=127.0.0.1:6379` in local development. The repository configuration supports `REDIS_URL` with priority over individual fallback fields.

### 6.3.13 Commands used during development

```powershell
Get-Service Memurai
Start-Service Memurai
Stop-Service Memurai
Restart-Service Memurai
Test-NetConnection 127.0.0.1 -Port 6379
```

### 6.3.14 Version verification

The supplied Memurai version is 4.3.2. Verify the service and port.

### 6.3.15 Expected terminal output

Service:

```text
Status   Name       DisplayName
------   ----       -----------
Running  Memurai    Memurai
```

Port test:

```text
TcpTestSucceeded : True
```

### 6.3.16 Troubleshooting common installation problems

| Problem | Resolution |
|---|---|
| Port 6379 not reachable | Start Memurai and verify the configured port |
| Service cannot start | Review service logs and port conflicts |
| Backend Redis status is down | Verify `REDIS_ADDR`, `REDIS_URL`, credentials, and service status |
| Authentication failure | Verify the Redis-compatible credentials |

### 6.3.17 Advantages

- Windows-native Redis-compatible service;
- local Redis-style development;
- supports Pub/Sub and key/value operations;
- avoids a Linux-only Redis dependency on Windows.

### 6.3.18 Conclusion

Memurai Developer 4.3.2 is confirmed used by the Quorum backend environment. The service is Running, Automatic, and reachable on port 6379.

### Figure 12: Memurai service status

> **Screenshot placeholder:** Capture `Get-Service Memurai` showing Running and Automatic startup.

### Figure 13: Memurai port verification

> **Screenshot placeholder:** Capture `Test-NetConnection 127.0.0.1 -Port 6379` showing `TcpTestSucceeded : True`.

---

# 7. Additional Installed Applications

The applications in this chapter are present in the supplied inventory. Their use in Quorum is not verified unless explicitly stated. They are documented separately to prevent accidental claims of project usage.

## 7.1 MongoDB Compass

### 7.1.1 Introduction

MongoDB Compass is a graphical MongoDB management and query tool.

### 7.1.2 Purpose and importance

Compass can browse databases, collections, documents, indexes, and query plans.

### 7.1.3 Role in the Quorum project

**Installed; use not verified.** It may be used for database inspection, but no Quorum source code requires Compass.

### 7.1.4 Verified version

MongoDB Compass 1.53.4.

### 7.1.5 Official website and download

- [MongoDB official website](https://www.mongodb.com/)
- [MongoDB Compass download](https://www.mongodb.com/try/download/compass)

### 7.1.6 Reproducible installation procedure

1. Open the official Compass download page.
2. Select the Windows 64-bit package.
3. Run the installer.
4. Complete the installation.
5. Launch Compass.
6. Connect to `mongodb://127.0.0.1:27017`.
7. Select the `quorum` database.

### 7.1.7 Configuration and verification

Use the verified local URI only for local development. Do not paste real Atlas credentials into screenshots.

### 7.1.8 Conclusion

Compass 1.53.4 is installed, but Quorum usage is not verified.

---

## 7.2 Docker Desktop

### 7.2.1 Introduction

Docker Desktop provides container management, Docker Engine, Docker CLI, and related developer tooling.

### 7.2.2 Purpose and importance

Docker can package services and dependencies into containers for reproducible deployment.

### 7.2.3 Role in the Quorum project

**Installed; use not verified.** The project configuration does not establish that Docker Desktop was used to run Quorum.

### 7.2.4 Verified version

Docker Desktop 4.102.0.

### 7.2.5 Official website and download

- [Docker official website](https://www.docker.com/)
- [Docker Desktop download](https://www.docker.com/products/docker-desktop/)

### 7.2.6 Reproducible installation procedure

1. Open the official Docker Desktop page.
2. Download the Windows AMD64 installer.
3. Run the installer.
4. Choose the requested backend and installation options.
5. Restart Windows if prompted.
6. Start Docker Desktop.
7. Accept the terms and complete initial setup.
8. Verify with `docker --version`.

### 7.2.7 Configuration and verification

```powershell
docker --version
docker info
```

Do not claim that Quorum containers were built or run unless evidence is available.

### 7.2.8 Conclusion

Docker Desktop 4.102.0 is installed, but its use in Quorum is not verified.

---

## 7.3 PostgreSQL

### 7.3.1 Introduction

PostgreSQL is a relational database management system.

### 7.3.2 Purpose and importance

PostgreSQL supports structured relational data, SQL transactions, indexes, and administration.

### 7.3.3 Role in the Quorum project

**Installed; use not verified.** Quorum's verified database is MongoDB, not PostgreSQL.

### 7.3.4 Verified version

PostgreSQL 19.0-2.

### 7.3.5 Official website and download

- [PostgreSQL official website](https://www.postgresql.org/)
- [PostgreSQL Windows installers](https://www.postgresql.org/download/windows/)

### 7.3.6 Reproducible installation procedure

1. Open the official Windows download page.
2. Download the EDB installer for the selected PostgreSQL version.
3. Run the installer.
4. Choose the server components.
5. Set a strong database superuser password.
6. Choose a port, usually 5432.
7. Select locale and service options.
8. Complete the installer.
9. Verify with `psql --version`.

### 7.3.7 Configuration and verification

Do not expose the database superuser password in documentation.

### 7.3.8 Conclusion

PostgreSQL 19.0-2 is installed, but it is not verified as used by Quorum.

---

## 7.4 pgAdmin 4

### 7.4.1 Introduction

pgAdmin 4 is a graphical administration tool for PostgreSQL.

### 7.4.2 Purpose and importance

pgAdmin supports database administration, SQL execution, schema browsing, and server monitoring.

### 7.4.3 Role in the Quorum project

**Installed; use not verified.** Quorum's verified database is MongoDB.

### 7.4.4 Verified version

pgAdmin 4 9.19.

### 7.4.5 Official website and download

- [pgAdmin official website](https://www.pgadmin.org/)
- [pgAdmin 4 Windows download](https://www.pgadmin.org/download/pgadmin-4-windows/)

### 7.4.6 Reproducible installation procedure

1. Open the official Windows download page.
2. Download the pgAdmin 4 Windows installer.
3. Run the installer.
4. Complete the installation.
5. Launch pgAdmin 4.
6. Register a PostgreSQL server only when a valid server and credentials are available.

### 7.4.7 Conclusion

pgAdmin 4 9.19 is installed, but its use in Quorum is not verified.

---

## 7.5 Eclipse Temurin JDK

### 7.5.1 Introduction

Eclipse Temurin is a distribution of OpenJDK.

### 7.5.2 Purpose and importance

The JDK provides Java compilers and runtime tools for Java-based applications.

### 7.5.3 Role in the Quorum project

**Installed; use not verified.** The primary Quorum backend is Go and the frontend is Node.js/TypeScript.

### 7.5.4 Verified version

Eclipse Temurin JDK 25.0.5.10002.

### 7.5.5 Official website and download

- [Eclipse Adoptium](https://adoptium.net/)
- [Temurin JDK 25 downloads](https://adoptium.net/temurin/releases/?version=25)

### 7.5.6 Reproducible installation procedure

1. Open the Temurin JDK 25 download page.
2. Select Windows x64.
3. Download the JDK MSI or archive.
4. Run the installer or extract the archive.
5. Configure `JAVA_HOME` and PATH if required.
6. Verify with `java -version` and `javac -version`.

### 7.5.7 Conclusion

Eclipse Temurin JDK 25.0.5.10002 is installed, but it is not verified as used by Quorum.

---

## 7.6 GitHub Desktop

### 7.6.1 Introduction

GitHub Desktop is a graphical Git client.

### 7.6.2 Purpose and importance

It provides repository browsing, visual diffs, commits, branches, and synchronization.

### 7.6.3 Role in the Quorum project

**Installed; use not verified.** Git source control is confirmed, but GitHub Desktop is not proven to be the client used.

### 7.6.4 Verified version

GitHub Desktop 3.6.11.

### 7.6.5 Official website and download

- [GitHub](https://github.com/)
- [GitHub Desktop](https://github.com/apps/desktop)

### 7.6.6 Reproducible installation procedure

1. Open the official GitHub Desktop page.
2. Download the Windows installer.
3. Run the installer.
4. Sign in when needed.
5. Add or clone the repository.
6. Review changes before committing.

### 7.6.7 Conclusion

GitHub Desktop 3.6.11 is installed, but its use in Quorum is not verified.

---

## 7.7 GitHub Copilot

### 7.7.1 Introduction

GitHub Copilot provides AI-assisted coding features in supported editors and tools.

### 7.7.2 Purpose and importance

It can assist with code generation, explanation, review, and documentation.

### 7.7.3 Role in the Quorum project

**Installed; use not verified.** The supplied inventory confirms GitHub Copilot 1.4.0, but the project does not prove that Copilot generated or reviewed any Quorum code.

### 7.7.4 Verified version

GitHub Copilot 1.4.0.

### 7.7.5 Official website and download

- [GitHub](https://github.com/)
- [GitHub Copilot](https://github.com/features/copilot)

### 7.7.6 Reproducible installation procedure

1. Open the official GitHub Copilot page.
2. Choose the supported editor or application.
3. Install the corresponding extension or application.
4. Sign in with an authorized GitHub account.
5. Verify the extension or application is enabled.

### 7.7.7 Conclusion

GitHub Copilot 1.4.0 is installed, but its use in Quorum is not verified.

---

## 7.8 Antigravity

### 7.8.1 Introduction

Antigravity is an agentic development platform with web, desktop, CLI, IDE, and SDK surfaces.

### 7.8.2 Purpose and importance

It is designed for agent-first development and managing multiple local agents.

### 7.8.3 Role in the Quorum project

**Not used to develop Quorum.** This is an explicit supplied restriction.

### 7.8.4 Verified version

Antigravity 2.34.0.

### 7.8.5 Official website and download

- [Google Antigravity](https://antigravity.google/)
- [Antigravity download](https://antigravity.google/download/)

### 7.8.6 Installation and usage status

The application is present in the supplied inventory. No installation procedure is asserted as the original procedure, and no Quorum development activity is attributed to it.

### 7.8.7 Conclusion

Antigravity 2.34.0 is installed but was not used to develop Quorum.

---

## 7.9 Antigravity IDE

### 7.9.1 Introduction

Antigravity IDE is the agentic IDE surface of the Antigravity platform.

### 7.9.2 Purpose and importance

It provides an IDE with agent management and codebase understanding features.

### 7.9.3 Role in the Quorum project

**Not used to develop Quorum.** This is an explicit supplied restriction.

### 7.9.4 Verified version

Antigravity IDE 2.9.0.

### 7.9.5 Official website and download

- [Google Antigravity](https://antigravity.google/)
- [Antigravity IDE](https://antigravity.google/product/antigravity-ide/)

### 7.9.6 Installation and usage status

The IDE is present in the supplied inventory. No installation history or Quorum usage is claimed.

### 7.9.7 Conclusion

Antigravity IDE 2.9.0 is installed but was not used to develop Quorum.

---

# 8. Complete Installed Software Inventory

| # | Software | Verified version | Quorum usage status |
|---|---|---|---|
| 1 | Go | 1.27.5 | Confirmed used |
| 2 | Node.js | 24.22.3 | Confirmed used |
| 3 | npm | 11.19.1 | Confirmed used |
| 4 | Python | 3.13.14 | Installed; use not verified |
| 5 | Git | 2.56.0.windows.1 | Confirmed used |
| 6 | Visual Studio Code | 1.150.0 | Confirmed used |
| 7 | Google Chrome | 158.0.8127.108 | Confirmed used for development/testing |
| 8 | MSYS2 | 20261120 | Installed; use not verified |
| 9 | MongoDB Community Server | 9.0.9 | Confirmed used |
| 10 | MongoDB Shell | 2.14.4 | Confirmed used for verification |
| 11 | Memurai Developer | 4.3.2 | Confirmed used |
| 12 | MongoDB Compass | 1.53.4 | Installed; use not verified |
| 13 | Docker Desktop | 4.102.0 | Installed; use not verified |
| 14 | PostgreSQL | 19.0-2 | Installed; use not verified |
| 15 | pgAdmin 4 | 9.19 | Installed; use not verified |
| 16 | Eclipse Temurin JDK | 25.0.5.10002 | Installed; use not verified |
| 17 | GitHub Desktop | 3.6.11 | Installed; use not verified |
| 18 | GitHub Copilot | 1.4.0 | Installed; use not verified |
| 19 | Antigravity | 2.34.0 | Not used to develop Quorum |
| 20 | Antigravity IDE | 2.9.0 | Not used to develop Quorum |

---

# 9. Core Tools versus Additional Applications

## 9.1 Core tools required by the verified Quorum workflow

The essential verified workflow uses:

- Go for backend compilation and tests;
- Node.js and npm for frontend dependency installation and scripts;
- Git for source control;
- VS Code for editing and integrated terminals;
- Chrome for browser testing;
- MongoDB Community Server for persistence;
- MongoDB Shell for database verification;
- Memurai for Redis-compatible backend behavior.

## 9.2 Supporting tools

Python and MSYS2 are installed but not established as required by the primary Quorum workflow.

## 9.3 Additional applications

MongoDB Compass, Docker Desktop, PostgreSQL, pgAdmin 4, Eclipse Temurin JDK, GitHub Desktop, and GitHub Copilot are installed but their use in Quorum is not verified.

Antigravity and Antigravity IDE were explicitly not used to develop Quorum.

---

# 10. Verified Configuration Summary

## 10.1 System and tool versions

| Component | Verified value |
|---|---|
| Windows | 10 Home Single Language |
| OS build | 28020 |
| Architecture | 64-bit |
| Go | 1.27.5 |
| Node.js | 24.22.3 |
| npm | 11.19.1 |
| Python | 3.13.14 |
| Git | 2.56.0.windows.1 |
| VS Code | 1.150.0 |
| Chrome | 158.0.8127.108 |
| MSYS2 | 20261120 |

## 10.2 MongoDB configuration

| Setting | Verified value |
|---|---|
| Server version | 9.0.9 |
| Service name | MongoDB |
| Service status | Running |
| Startup type | Automatic |
| URI | mongodb://127.0.0.1:27017 |
| Database | quorum |
| Shell version | 2.14.4 |
| Shell directory | C:\Program Files\MongoDB\mongosh-2.14.4-win32-x64\bin |
| Ping result | `{ ok: 1 }` |

## 10.3 Memurai configuration

| Setting | Verified value |
|---|---|
| Version | 4.3.2 |
| Service name | Memurai |
| Service status | Running |
| Startup type | Automatic |
| Port | 6379 |
| Port test | Reachable |

## 10.4 Backend health verification

Verified health endpoint results:

- HTTP status: **200**
- Overall status: **ok**
- MongoDB status: **up**
- Redis status: **up**

The health result demonstrates that both local MongoDB and Redis-compatible Memurai connectivity were available when the endpoint was checked.

### Figure 14: Backend health endpoint

> **Screenshot placeholder:** Capture the browser or PowerShell response for `http://localhost:8080/api/health`, showing HTTP 200 and `mongodb: up`, `redis: up`.

---

# 11. Troubleshooting Reference

## 11.1 Command not recognized

1. Open a new PowerShell window.
2. Verify the executable exists.
3. Check PATH.
4. Repair or reinstall the application.
5. Run the version command again.

## 11.2 MongoDB service will not start

1. Run PowerShell as Administrator.
2. Run `Get-Service MongoDB`.
3. Review MongoDB logs.
4. Verify data and log directory permissions.
5. Check port 27017 for conflicts.
6. Start the service again.

## 11.3 MongoDB ping fails

1. Confirm MongoDB is Running.
2. Confirm `mongodb://127.0.0.1:27017`.
3. Run `mongosh`.
4. Execute `db.adminCommand({ ping: 1 })`.
5. Check firewall rules.

## 11.4 Memurai is not reachable

1. Run `Get-Service Memurai`.
2. Confirm status Running.
3. Run `Test-NetConnection 127.0.0.1 -Port 6379`.
4. Check whether another process uses port 6379.
5. Review Memurai configuration and logs.

## 11.5 Backend health is degraded

1. Open `http://localhost:8080/api/health`.
2. Check the `mongodb` and `redis` fields.
3. If MongoDB is down, verify the MongoDB service and URI.
4. If Redis is down, verify Memurai and `REDIS_ADDR` or `REDIS_URL`.
5. Restart the backend after correcting configuration.

## 11.6 npm peer-dependency conflict

1. Inspect `package.json` and `package-lock.json`.
2. Identify the incompatible peer versions.
3. Update the dependency to a compatible version.
4. Run `npm install`.
5. Run `npm run lint`.

Do not use `--force` or `--legacy-peer-deps` as the primary solution because these options can accept an invalid dependency tree.

## 11.7 VS Code cannot find `code`

1. Close all PowerShell windows.
2. Reopen PowerShell.
3. Run `where.exe code`.
4. If missing, repair VS Code and enable Add to PATH.

## 11.8 Frontend port is unavailable

1. Identify the process using port 3000.
2. Stop the process if it is safe to do so.
3. Start `npm run dev` again.

## 11.9 Go module errors

1. Confirm the current directory is `backend`.
2. Run `go env GOMOD`.
3. Run `go mod download`.
4. Run `go test ./...`.

---

# 12. Overall Installation and Environment Readiness

The environment is ready for the essential Quorum workflow when:

1. `go version` reports Go 1.27.5.
2. `node --version` reports v24.22.3.
3. `npm --version` reports 11.19.1.
4. `git --version` reports Git 2.56.0.windows.1.
5. `code --version` reports VS Code 1.150.0.
6. MongoDB service is Running and Automatic.
7. MongoDB ping returns `{ ok: 1 }`.
8. Memurai service is Running and Automatic.
9. Port 6379 is reachable.
10. The Go backend health endpoint returns HTTP 200 with MongoDB and Redis status `up`.
11. The frontend development server starts with `npm run dev`.
12. Chrome can open the frontend URL.

The supplied environment meets these verified readiness checks.

---

# 13. Conclusion

This manual documents the verified Quorum development environment and provides reproducible Windows installation procedures for the core tools and services.

The essential Quorum stack is:

- Go 1.27.5 for the backend;
- Node.js 24.22.3 and npm 11.19.1 for frontend tooling;
- Git and VS Code for source editing and control;
- Chrome for browser testing;
- MongoDB Community Server 9.0.9 and MongoDB Shell 2.14.4 for local persistence and verification;
- Memurai Developer 4.3.2 for Redis-compatible local behavior.

The additional applications are clearly identified as installed without verified Quorum usage. Antigravity and Antigravity IDE are explicitly documented as not used to develop Quorum.

No passwords, JWT secrets, access tokens, or private credentials are included in this document.

---

# 14. Official References

The following official resources were used for the software and download references:

| Software | Official reference |
|---|---|
| Go | https://go.dev/ |
| Go downloads | https://go.dev/dl/ |
| Node.js | https://nodejs.org/ |
| Node.js downloads | https://nodejs.org/en/download |
| npm | https://docs.npmjs.com/ |
| Python | https://www.python.org/ |
| Python Windows downloads | https://www.python.org/downloads/windows/ |
| Git | https://git-scm.com/ |
| Git for Windows | https://git-scm.com/download/win |
| Visual Studio Code | https://code.visualstudio.com/ |
| VS Code downloads | https://code.visualstudio.com/Download |
| Google Chrome | https://www.google.com/chrome/ |
| MSYS2 | https://www.msys2.org/ |
| MongoDB | https://www.mongodb.com/ |
| MongoDB Community Server | https://www.mongodb.com/try/download/community |
| MongoDB Shell | https://www.mongodb.com/try/download/shell |
| MongoDB Compass | https://www.mongodb.com/try/download/compass |
| Memurai | https://www.memurai.com/ |
| Memurai download | https://www.memurai.com/get-memurai |
| Docker | https://www.docker.com/ |
| Docker Desktop | https://www.docker.com/products/docker-desktop/ |
| PostgreSQL | https://www.postgresql.org/ |
| PostgreSQL Windows installers | https://www.postgresql.org/download/windows/ |
| pgAdmin | https://www.pgadmin.org/ |
| pgAdmin Windows download | https://www.pgadmin.org/download/pgadmin-4-windows/ |
| Eclipse Temurin | https://adoptium.net/ |
| Temurin JDK 25 | https://adoptium.net/temurin/releases/?version=25 |
| GitHub | https://github.com/ |
| GitHub Desktop | https://github.com/apps/desktop |
| GitHub Copilot | https://github.com/features/copilot |
| Google Antigravity | https://antigravity.google/ |
| Antigravity download | https://antigravity.google/download/ |
| Antigravity IDE | https://antigravity.google/product/antigravity-ide/ |

> **Reference note:** Download pages and software names are official links. Versions supplied for the environment are treated as verified facts; current download-page availability may change after this document is written.