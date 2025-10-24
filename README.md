# Confluent Schema Registry GitHub Action

A GitHub Action to validate, check compliance, and apply AVRO schema changes to
Confluent Schema Registry.

## Features

- ✅ **Validate**: Validate AVRO schema files for syntax correctness
- 🔍 **Check**: Check schema compatibility against existing subjects in Schema
  Registry
- 🚀 **Apply**: Register/apply schemas to Schema Registry subjects

## Inputs

| Input                      | Description                                                    | Required                         | Default |
| -------------------------- | -------------------------------------------------------------- | -------------------------------- | ------- |
| `action`                   | Action to perform: `validate`, `check`, or `apply`             | Yes                              | -       |
| `schema-file-path`         | Path to the AVRO schema file (e.g., `kafka/schemas/Deal.avsc`) | Yes                              | -       |
| `subject`                  | Schema Registry subject name                                   | Required for `check` and `apply` | -       |
| `schema-registry-url`      | Schema Registry URL                                            | Required for `check` and `apply` | -       |
| `schema-registry-user`     | Schema Registry username for authentication                    | Required for `check` and `apply` | -       |
| `schema-registry-password` | Schema Registry password for authentication                    | Required for `check` and `apply` | -       |

## Outputs

| Output              | Description                                    |
| ------------------- | ---------------------------------------------- |
| `validation-result` | Result of the validation/check/apply operation |
| `schema-id`         | Schema ID (returned for `apply` action)        |
| `schema-version`    | Schema version (returned for `apply` action)   |

## Usage Examples

### 1. Validate Schema (on Pull Request)

Validate AVRO schema syntax without connecting to Schema Registry:

```yaml
name: Validate Schema
on:
  pull_request:
    paths:
      - 'kafka/schemas/**/*.avsc'

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Validate AVRO Schema
        uses: org/confluent-schema-registry-github-action@v1
        with:
          action: validate
          schema-file-path: kafka/schemas/Deal.avsc
```

### 2. Check Schema Compatibility (on Pull Request)

Check if schema changes are compatible with existing schemas in Schema Registry:

```yaml
name: Check Schema Compatibility
on:
  pull_request:
    paths:
      - 'kafka/schemas/**/*.avsc'

jobs:
  check-compatibility:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Check Staging Compatibility
        uses: org/confluent-schema-registry-github-action@v1
        with:
          action: check
          schema-file-path: kafka/schemas/Deal.avsc
          subject: deal-value
          schema-registry-url: ${{ secrets.STAGING_SCHEMA_REGISTRY_URL }}
          schema-registry-user: ${{ secrets.STAGING_SCHEMA_REGISTRY_USER }}
          schema-registry-password:
            ${{ secrets.STAGING_SCHEMA_REGISTRY_PASSWORD }}
```

### 3. Apply Schema to Registry (on merge to master)

Apply/register schema changes to Schema Registry after merge:

```yaml
name: Apply Schema Changes
on:
  push:
    branches:
      - master
    paths:
      - 'kafka/schemas/**/*.avsc'

jobs:
  apply-to-staging:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Apply to Staging
        uses: your-org/confluent-schema-registry-github-action@v1
        with:
          action: apply
          schema-file-path: kafka/schemas/Deal.avsc
          subject: deal-value
          schema-registry-url: ${{ secrets.STAGING_SCHEMA_REGISTRY_URL }}
          schema-registry-user: ${{ secrets.STAGING_SCHEMA_REGISTRY_USER }}
          schema-registry-password:
            ${{ secrets.STAGING_SCHEMA_REGISTRY_PASSWORD }}

  apply-to-production:
    runs-on: ubuntu-latest
    needs: apply-to-staging
    steps:
      - uses: actions/checkout@v4

      - name: Apply to Production
        uses: your-org/confluent-schema-registry-github-action@v1
        with:
          action: apply
          schema-file-path: kafka/schemas/Deal.avsc
          subject: deal-value
          schema-registry-url: ${{ secrets.PROD_SCHEMA_REGISTRY_URL }}
          schema-registry-user: ${{ secrets.PROD_SCHEMA_REGISTRY_USER }}
          schema-registry-password: ${{ secrets.PROD_SCHEMA_REGISTRY_PASSWORD }}
```

### 4. Complete Workflow (Validate → Check → Apply)

A comprehensive workflow that validates on PR, checks compatibility, and applies
on merge:

```yaml
name: Schema Registry Workflow

on:
  pull_request:
    paths:
      - 'kafka/schemas/**/*.avsc'
  push:
    branches:
      - main
    paths:
      - 'kafka/schemas/**/*.avsc'

jobs:
  validate:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Validate Schema
        uses: your-org/confluent-schema-registry-github-action@v1
        with:
          action: validate
          schema-file-path: kafka/schemas/Deal.avsc

  check-compatibility:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    needs: validate
    steps:
      - uses: actions/checkout@v4

      - name: Check Compatibility
        uses: your-org/confluent-schema-registry-github-action@v1
        with:
          action: check
          schema-file-path: kafka/schemas/Deal.avsc
          subject: deal-value
          schema-registry-url: ${{ secrets.STAGING_SCHEMA_REGISTRY_URL }}
          schema-registry-user: ${{ secrets.STAGING_SCHEMA_REGISTRY_USER }}
          schema-registry-password:
            ${{ secrets.STAGING_SCHEMA_REGISTRY_PASSWORD }}

  apply-staging:
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Apply to Staging
        id: apply-staging
        uses: your-org/confluent-schema-registry-github-action@v1
        with:
          action: apply
          schema-file-path: kafka/schemas/Deal.avsc
          subject: deal-value
          schema-registry-url: ${{ secrets.STAGING_SCHEMA_REGISTRY_URL }}
          schema-registry-user: ${{ secrets.STAGING_SCHEMA_REGISTRY_USER }}
          schema-registry-password:
            ${{ secrets.STAGING_SCHEMA_REGISTRY_PASSWORD }}

      - name: Print Schema Info
        run: |
          echo "Schema ID: ${{ steps.apply-staging.outputs.schema-id }}"
          echo "Schema Version: ${{ steps.apply-staging.outputs.schema-version }}"

  apply-production:
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    needs: apply-staging
    steps:
      - uses: actions/checkout@v4

      - name: Apply to Production
        uses: your-org/confluent-schema-registry-github-action@v1
        with:
          action: apply
          schema-file-path: kafka/schemas/Deal.avsc
          subject: deal-value
          schema-registry-url: ${{ secrets.PROD_SCHEMA_REGISTRY_URL }}
          schema-registry-user: ${{ secrets.PROD_SCHEMA_REGISTRY_USER }}
          schema-registry-password: ${{ secrets.PROD_SCHEMA_REGISTRY_PASSWORD }}
```

## Managing Secrets

It's recommended to store Schema Registry credentials as GitHub Secrets:

1. Go to your repository Settings → Secrets and variables → Actions
2. Add the following secrets:
   - `STAGING_SCHEMA_REGISTRY_URL`
   - `STAGING_SCHEMA_REGISTRY_USER`
   - `STAGING_SCHEMA_REGISTRY_PASSWORD`
   - `PROD_SCHEMA_REGISTRY_URL`
   - `PROD_SCHEMA_REGISTRY_USER`
   - `PROD_SCHEMA_REGISTRY_PASSWORD`

This allows you to configure different Schema Registry environments (staging,
production) for different workflow steps.

## How It Works

### Validate Action

- Reads the AVRO schema file
- Performs comprehensive AVRO schema validation using the
  [avsc](https://github.com/mtth/avsc) library
- Validates schema structure, field types, and AVRO specification compliance
- Does not connect to Schema Registry

### Check Action

- Reads the AVRO schema file
- Connects to Schema Registry
- Tests compatibility with existing schema versions for the subject
- Returns compatibility status

### Apply Action

- Reads the AVRO schema file
- Connects to Schema Registry
- Checks compatibility (with warning if incompatible)
- Registers the schema to the specified subject
- Returns schema ID and version

## Development

### Setup

```bash
npm install
```

### Build

```bash
npm run bundle
```

### Test

Run all tests:

```bash
npm test
```

The test suite includes:

**Validate Action Tests** (`__tests__/validate.test.ts`):

**Check Compatibility Action Tests** (`__tests__/check-compatibility.test.ts`):

**Apply Schema Action Tests** (`__tests__/apply-schema.test.ts`):

**Prerequisites:**

- Docker and Docker Compose must be installed and running
- Tests spin up Apicurio Registry (Confluent Schema Registry compatible) using
  Testcontainers
- Tests automatically handle container lifecycle (start/stop/cleanup)

**Docker Compose Stack** (`docker-compose.test.yml`):

- Apicurio Registry with in-memory storage (fast startup)

The test setup uses Apicurio Registry instead of Confluent's full Kafka stack
for much faster test execution. Apicurio Registry is compatible with Confluent
Schema Registry API. On first run, Docker images will be downloaded.

### Format

```bash
npm run format:write
```

### Lint

```bash
npm run lint
```
