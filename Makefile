COMPOSE_FILE := infra/compose/compose.local.yml
COMPOSE := docker compose -f $(COMPOSE_FILE)

.PHONY: help doctor setup up down logs test lint build
.DEFAULT_GOAL := help

help:
	@printf '%s\n' 'doctor: check prerequisites and Compose' 'setup: install dependencies from the lockfile' 'up: run the CLI in isolation and exit' 'down: explain the CLI life cycle' 'logs: explain where the CLI output goes' 'test: run npm test' 'lint: run npm run check' 'build: build the local package'

doctor:
	node -e "if (Number(process.versions.node.split('.')[0]) < 24) { console.error('Use Node.js 24+'); process.exit(1); } console.log(process.version)"
	npm --version
	git --version
	docker version --format '{{.Server.Version}}'
	docker compose version
	docker image inspect node:24-bookworm --format '{{.Id}}'
	$(COMPOSE) config --quiet

setup:
	@test ! -e node_modules && test ! -L node_modules || { printf '%s\n' 'node_modules already exists; review it before running npm ci.' >&2; exit 1; }
	$(MAKE) doctor
	npm ci --ignore-scripts --no-audit --no-fund

up:
	$(COMPOSE) --project-name agentdevkit-local-$$$$ run --rm --no-deps --pull never -T cli --version --json

down:
	@printf '%s\n' 'The CLI exits after each run; there is no persistent service to stop.'

logs:
	@printf '%s\n' 'The CLI prints its output to the terminal during each run.'

test:
	npm test

lint:
	npm run check

build:
	@node -e 'const fs=require("node:fs"),p=require("node:path"),v=require("./package.json").version; if(!/^\d+\.\d+\.\d+$$/.test(v)) throw Error("Invalid version"); for(const d of [".agent-tests",p.join(".agent-tests","release")]) { try { const s=fs.lstatSync(d); if(!s.isDirectory() || s.isSymbolicLink()) throw Error("Unsafe release directory: "+d); } catch(e) { if(e.code!=="ENOENT") throw e; } } try { fs.lstatSync(p.join(".agent-tests","release",v)); console.error("The release directory already exists; keep it and review it before building."); process.exit(1); } catch(e) { if(e.code!=="ENOENT") throw e; }'
	npm run build
