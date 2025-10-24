import { jest } from '@jest/globals'
import * as path from 'path'
import * as core from '../__fixtures__/core.js'

jest.unstable_mockModule('@actions/core', () => core)

const { run } = await import('../src/main.js')

describe('Validate Action', () => {
  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('Valid Schemas', () => {
    it('validates a simple valid AVRO schema', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/valid-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'validate'
          case 'schema-file-path':
            return schemaPath
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith('validation-result', 'valid')

      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema validation successful')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('Schema type: record')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('Schema name: com.test.TestRecord')
      )
    })

    it('validates a complex AVRO schema with all features', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/complex-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'validate'
          case 'schema-file-path':
            return schemaPath
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith('validation-result', 'valid')

      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema validation successful')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('Schema type: record')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('Schema name: com.example.test.ComplexRecord')
      )
    })

    it('validates a primitive type schema', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/primitive-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'validate'
          case 'schema-file-path':
            return schemaPath
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).not.toHaveBeenCalled()
      expect(core.setOutput).toHaveBeenCalledWith('validation-result', 'valid')

      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('✓ Schema validation successful')
      )
      expect(core.info).toHaveBeenCalledWith(
        expect.stringMatching('Schema type: string')
      )
    })
  })

  describe('Invalid Schemas', () => {
    it('fails on non-existent schema file', async () => {
      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'validate'
          case 'schema-file-path':
            return '/nonexistent/path/schema.avsc'
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringContaining('Schema file not found')
      )
      expect(core.setOutput).not.toHaveBeenCalledWith(
        'validation-result',
        'valid'
      )
    })

    it('fails on invalid JSON syntax', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/invalid-json.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'validate'
          case 'schema-file-path':
            return schemaPath
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('Invalid JSON in schema file')
      )
    })

    it('fails on invalid AVRO schema with undefined type', async () => {
      const schemaPath = path.join(
        process.cwd(),
        '__tests__/fixtures/invalid-avro-schema.avsc'
      )

      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'validate'
          case 'schema-file-path':
            return schemaPath
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('Invalid AVRO schema')
      )
      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('undefined type name')
      )
    })
  })

  describe('Action Type Validation', () => {
    it('fails on invalid action type', async () => {
      core.getInput.mockImplementation((name: string) => {
        switch (name) {
          case 'action':
            return 'invalid-action'
          case 'schema-file-path':
            return 'some-schema.avsc'
          default:
            return ''
        }
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('Invalid action: invalid-action')
      )
    })

    it('requires schema-file-path input', async () => {
      core.getInput.mockImplementation((name: string) => {
        return name === 'action' ? 'validate' : ''
      })

      await run()

      expect(core.setFailed).toHaveBeenCalledWith(
        expect.stringMatching('Input "schema-file-path" is required')
      )
    })
  })
})
