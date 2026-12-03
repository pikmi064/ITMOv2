.PHONY: setup backend dev test build evidence

setup:
	npm ci
	npx playwright install chromium

backend:
	python3 backend.py

dev:
	npm run dev

test:
	npm test

build:
	npm run build

evidence:
	CAPTURE_EVIDENCE=1 npm test -- tests/demo.spec.js
