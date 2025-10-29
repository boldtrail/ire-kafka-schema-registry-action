import { jest } from '@jest/globals'
import * as path from 'path'
import * as fs from 'fs'
import { SchemaRegistryClient } from '@confluentinc/schemaregistry'
import * as core from '../__fixtures__/core.js'

jest.unstable_mockModule('@actions/core', () => core)

const { run } = await import('../src/main.js')

describe('Apply Schema Action', () => {
  const schemaRegistryUrl = 'http://localhost:8080/apis/ccompat/v7'
  const testSubject = 'apply-test-subject'

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('Schema Registration Tests', () => {
    it('should successfully register a new schema to a new subject', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return schemaPath
          case 'subject':
            return `${testSubject}-new-1`
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith(
        'validation-result',
        'applied'
      )
      expect(core.setOutput).toHaveBeenCalledWith(
        'schema-id',
        expect.any(String)
      )
      expect(core.setOutput).toHaveBeenCalledWith(
        'schema-version',
        expect.any(String)
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema registered successfully')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching(/Schema ID: \d+/)
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching(/Schema Version: \d+/)
      )
    })

    it('should successfully register a compatible schema to an existing subject', async () => {
      const subjectName = `${testSubject}-compatible-update`
      const client = new SchemaRegistryClient({
        baseURLs: [schemaRegistryUrl]
      })

      const baseSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/base-schema-v1.avsc'
      )
      const baseSchemaContent = fs.readFileSync(baseSchemaPath, 'utf8')

      await client.register(subjectName, {
        schemaType: 'AVRO',
        schema: baseSchemaContent
      })

      const compatibleSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/compatible-schema-v2.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return compatibleSchemaPath
          case 'subject':
            return subjectName
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith(
        'validation-result',
        'applied'
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema is compatible with existing versions')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema registered successfully')
      )
    })
  })

  describe('Input Validation Tests', () => {
    it('should fail when subject is missing', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return schemaPath
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('Input "subject" is required for apply action')
      )
    })

    it('should fail when schema-registry-url is missing', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return schemaPath
          case 'subject':
            return testSubject
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching(
          'Input "schema-registry-url" is required for apply action'
        )
      )
    })

    it('should fail when schema file does not exist', async () => {
      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return '/nonexistent/path/schema.avsc'
          case 'subject':
            return testSubject
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringContaining('Schema file not found')
      )
    })

    it('should log authentication when credentials are provided', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return schemaPath
          case 'subject':
            return `${testSubject}-auth-test`
          case 'schema-registry-url':
            return schemaRegistryUrl
          case 'schema-registry-user':
            return 'testuser'
          case 'schema-registry-password':
            return 'testpass'
          default:
            return ''
        }
      })

      await run()

      expect(core.info).toHaveBeenCalledWith(
        'Using SASL authentication (SCRAM-SHA-512) for Schema Registry'
      )
    })
  })

  describe('Schema Registry Connection Tests', () => {
    it('should fail with invalid schema registry URL', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return schemaPath
          case 'subject':
            return testSubject
          case 'schema-registry-url':
            return 'http://invalid-host:9999'
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('Failed to apply schema')
      )
    })
  })

  describe('Complex Schema Tests', () => {
    it('should successfully register a complex schema with nested types', async () => {
      const complexSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/complex-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return complexSchemaPath
          case 'subject':
            return `${testSubject}-complex`
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith(
        'validation-result',
        'applied'
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema registered successfully')
      )
    })

    it('should successfully register a primitive type schema', async () => {
      const primitiveSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/primitive-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'apply'
          case 'schema-file-path':
            return primitiveSchemaPath
          case 'subject':
            return `${testSubject}-primitive`
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith(
        'validation-result',
        'applied'
      )
    })
  })
})
