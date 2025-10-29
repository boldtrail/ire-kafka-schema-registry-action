import { jest } from '@jest/globals'
import * as path from 'path'
import * as core from '../__fixtures__/core.js'

jest.unstable_mockModule('@actions/core', () => core)

const { run } = await import('../src/main.js')

describe('Check Compatibility Action', () => {
  const schemaRegistryUrl = 'http://localhost:8080/apis/ccompat/v7'
  const testSubject = 'test-user-subject'

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('Schema Compatibility Tests', () => {
    it('should succeed when checking a compatible schema', async () => {
      const compatibleSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/compatible-schema-v2.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
          case 'schema-file-path':
            return compatibleSchemaPath
          case 'subject':
            return testSubject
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
        'compatible'
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema is compatible with existing versions')
      )
    })

    it('should fail when checking an incompatible schema', async () => {
      const incompatibleSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/incompatible-schema-v2.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
          case 'schema-file-path':
            return incompatibleSchemaPath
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
        expect.stringMatching('Schema is NOT compatible with existing versions')
      )
      expect(core.setOutput).not.toHaveBeenCalledWith(
        'validation-result',
        'compatible'
      )
    })

    it('should handle checking against non-existent subject', async () => {
      const compatibleSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/compatible-schema-v2.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
          case 'schema-file-path':
            return compatibleSchemaPath
          case 'subject':
            return 'non-existent-subject'
          case 'schema-registry-url':
            return schemaRegistryUrl
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringContaining(
          "No version 'latest' found for artifact with ID 'non-existent-subject'"
        )
      )
    })
  })

  describe('Input Validation Tests', () => {
    it('should fail when subject is missing for check action', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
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
        expect.stringMatching('Input "subject" is required for check action')
      )
    })

    it('should fail when schema-registry-url is missing for check action', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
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
          'Input "schema-registry-url" is required for check action'
        )
      )
    })

    it('should fail when schema file does not exist', async () => {
      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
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
      const compatibleSchemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/compatible-schema-v2.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'check'
          case 'schema-file-path':
            return compatibleSchemaPath
          case 'subject':
            return testSubject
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
            return 'check'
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
        expect.stringMatching('Failed to check schema compatibility')
      )
    })
  })
})
