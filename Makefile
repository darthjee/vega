.PHONY: build-base push-base build build-fe-base push-fe-base build-fe push-fe build-circleci-base push-circleci-base build-production-base push-production-base dev dev-up setup tests standalone-tests standalone-tests-bash32 standalone-smoke

PROJECT?=vega
IMAGE?=$(PROJECT)
BASE_VERSION?=0.0.1
FE_IMAGE?=$(DOCKER_ID_USER)/vite_$(PROJECT)
PUSH_IMAGE=$(DOCKER_ID_USER)/dev_$(PROJECT)
DOCKER_FILE=dockerfiles/$(PROJECT)/Dockerfile
DOCKER_FILE_FE=dockerfiles/vite_$(PROJECT)/Dockerfile
DEV_COMPOSE=docker-compose -f docker-compose.yml -f docker-compose.ports.yml
# Local standalone images of bin/build_standalone.sh; the version is backend/package.json's.
STANDALONE_VERSION=$(shell bash -c '. bin/build_standalone.sh && backend_version')
STANDALONE_IMAGE=darthjee/dev_$(PROJECT)-standalone:$(STANDALONE_VERSION)

# ── Base images ────────────────────────────────────────────────────────────────

build-base:
	bin/image.sh build $(PROJECT)-base

push-base:
	bin/image.sh push $(PROJECT)-base

build-circleci-base:
	bin/image.sh build circleci_$(PROJECT)-base

push-circleci-base:
	bin/image.sh push circleci_$(PROJECT)-base

build-production-base:
	bin/image.sh build production_$(PROJECT)-base

push-production-base:
	bin/image.sh push production_$(PROJECT)-base

build-fe-base:
	bin/image.sh build vite_$(PROJECT)-base

push-fe-base:
	bin/image.sh push vite_$(PROJECT)-base

# ── Backend ──────────────────────────────────────────────────────────────────
# Note: the 4 *-base images are published to Docker Hub; the leaf images vega
# (backend app) and production_vega, and the local dev_vega, are not. The
# exception is darthjee/vega, the release image of the standalone distribution,
# published by the release-vega CircleCI job (bin/release_vega.sh). See
# .claude/agents/infra.md "Backend image publishing" and
# docs/agents/architecture/infra.md.

build:
	docker build -f $(DOCKER_FILE) . -t $(IMAGE) -t $(PUSH_IMAGE) -t $(PUSH_IMAGE):$(BASE_VERSION)

# ── Frontend ─────────────────────────────────────────────────────────────────

build-fe:
	docker build -f $(DOCKER_FILE_FE) . -t $(FE_IMAGE) -t $(FE_IMAGE):$(BASE_VERSION)

push-fe:
	make build-fe
	docker push $(FE_IMAGE)
	docker push $(FE_IMAGE):$(BASE_VERSION)

# ── Development ───────────────────────────────────────────────────────────────

# setup, dev and dev-up load the ports file too: they start vega_mysql, and using the base file
# only would recreate a running one without its published port. tests uses the base file only.
setup: .env
	$(DEV_COMPOSE) run --rm $(PROJECT)_app yarn migration:run

dev:
	$(DEV_COMPOSE) run $(PROJECT)_app /bin/bash

dev-up:
	$(DEV_COMPOSE) up $(PROJECT)_proxy $(PROJECT)_app $(PROJECT)_fe

tests:
	docker-compose run $(PROJECT)_tests /bin/bash

# ── Standalone distribution ───────────────────────────────────────────────────
# `--env-file images` passes the pinned test images as build arguments. No port is published,
# so the base compose file is enough.

standalone-tests:
	docker-compose --env-file images run --rm --build standalone_tests

standalone-tests-bash32:
	docker-compose --env-file images run --rm --build standalone_tests_bash32

# Builds the local standalone images for the host architecture and smoke-tests them: static
# checks on the online image, then static and boot checks (--privileged) on the offline one.
standalone-smoke:
	bin/build_standalone.sh
	standalone/scripts/smoke_test.sh $(STANDALONE_IMAGE) online --static-only
	standalone/scripts/smoke_test.sh $(STANDALONE_IMAGE)-offline offline

# ── Environment files ─────────────────────────────────────────────────────────

.env:
	cp .env.dev.sample .env

.env.production:
	touch .env.production
