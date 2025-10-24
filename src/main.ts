import * as core from '@actions/core'
import * as fs from 'fs'
import * as path from 'path'
import avro from 'avsc'
import {
  SchemaRegistryClient,
  type SchemaInfo,
  type ClientConfig
} from '@confluentinc/schemaregistry'

/**
 * Validates an AVRO schema file for syntax correctness using avsc library
 */
async function validateSchema(schemaFilePath: string): Promise<void> {
  core.info(`Validating schema file: ${schemaFilePath}`)

  const schemaContent = fs.readFileSync(schemaFilePath, 'utf8')

  let schemaJson: avro.schema.AvroSchema
  try {
    schemaJson = JSON.parse(schemaContent) as avro.schema.AvroSchema
  } catch (error) {
    throw new Error(
      `Invalid JSON in schema file: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }

  try {
    const type = avro.Type.forSchema(schemaJson)

    core.info('✓ Schema validation successful')
    core.info(`  Schema type: ${type.typeName}`)
    core.info(`  Schema name: ${type.name}`)

    core.setOutput('validation-result', 'valid')
  } catch (error) {
    throw new Error(
      `Invalid AVRO schema: ${error instanceof Error ? error.message : String(error)}`
    )
  }
}

/**
 * Checks schema compliance against an existing subject in Schema Registry
 */
async function checkSchema(
  schemaFilePath: string,
  subject: string,
  clientConfig: ClientConfig
): Promise<void> {
  core.info(`Checking schema compliance for subject: ${subject}`)

  const schemaContent = fs.readFileSync(schemaFilePath, 'utf8')

  const client = new SchemaRegistryClient(clientConfig)

  const schemaInfo: SchemaInfo = {
    schemaType: 'AVRO',
    schema: schemaContent
  }

  try {
    const isCompatible = await client.testSubjectCompatibility(
      subject,
      schemaInfo
    )

    if (isCompatible) {
      core.info('✓ Schema is compatible with existing versions')
      core.setOutput('validation-result', 'compatible')
    } else {
      throw new Error('Schema is NOT compatible with existing versions')
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    throw new Error(`Failed to check schema compatibility: ${message}`)
  }
}

/**
 * Applies/registers a schema to a subject in Schema Registry
 */
async function applySchema(
  schemaFilePath: string,
  subject: string,
  clientConfig: ClientConfig
): Promise<void> {
  core.info(`Applying schema to subject: ${subject}`)

  const schemaContent = fs.readFileSync(schemaFilePath, 'utf8')

  const client = new SchemaRegistryClient(clientConfig)

  const schemaInfo: SchemaInfo = {
    schemaType: 'AVRO',
    schema: schemaContent
  }

  try {
    let subjectExists = false
    try {
      await client.getLatestSchemaMetadata(subject)
      subjectExists = true
    } catch {
      core.info('Subject does not exist yet, will create new subject')
    }

    if (subjectExists) {
      await checkSchema(schemaFilePath, subject, clientConfig)
    }

    const schemaId = await client.register(subject, schemaInfo)

    core.info(`✓ Schema registered successfully`)
    core.info(`Schema ID: ${schemaId}`)

    core.setOutput('validation-result', 'applied')
    core.setOutput('schema-id', schemaId.toString())

    const latestSchema = await client.getLatestSchemaMetadata(subject)
    if (latestSchema.version !== undefined) {
      core.info(`Schema Version: ${latestSchema.version}`)
      core.setOutput('schema-version', latestSchema.version.toString())
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    throw new Error(`Failed to apply schema: ${message}`)
  }
}

/**
 * The main function for the action.
 *
 * @returns Resolves when the action is complete.
 */
export async function run(): Promise<void> {
  try {
    // Get inputs
    const action = core.getInput('action', { required: true }).toLowerCase()
    const schemaFilePath = core.getInput('schema-file-path', { required: true })
    const subject = core.getInput('subject', { required: false })
    const schemaRegistryUrl = core.getInput('schema-registry-url', {
      required: false
    })
    const schemaRegistryUser = core.getInput('schema-registry-user', {
      required: false
    })
    const schemaRegistryPassword = core.getInput('schema-registry-password', {
      required: false
    })

    core.info(`Action: ${action}`)

    // Validate action type
    if (!['validate', 'check', 'apply'].includes(action)) {
      throw new Error(
        `Invalid action: ${action}. Must be one of: validate, check, apply`
      )
    }

    if (!schemaFilePath) {
      throw new Error('Input "schema-file-path" is required')
    }

    core.info(`Schema File: ${schemaFilePath}`)

    // Resolve schema file path
    const resolvedSchemaPath = path.resolve(process.cwd(), schemaFilePath)

    // Check if file exists
    try {
      if (!fs.statSync(resolvedSchemaPath).isFile()) {
        throw new Error(`Schema file is not a file: ${resolvedSchemaPath}`)
      }
    } catch {
      throw new Error(`Schema file not found: ${resolvedSchemaPath}`)
    }

    let clientConfig: ClientConfig | undefined

    if (action === 'check' || action === 'apply') {
      if (!subject) {
        throw new Error(`Input "subject" is required for ${action} action`)
      }

      if (!schemaRegistryUrl) {
        throw new Error(
          `Input "schema-registry-url" is required for ${action} action`
        )
      }

      core.info(`Subject: ${subject}`)
      core.info(`Schema Registry URL: ${schemaRegistryUrl}`)

      const config: ClientConfig = {
        baseURLs: [schemaRegistryUrl]
      }

      // Add authentication if provided
      if (schemaRegistryUser && schemaRegistryPassword) {
        config.basicAuthCredentials = {
          credentialsSource: 'SASL_INHERIT',
          sasl: {
            mechanism: 'SCRAM-SHA-512',
            username: schemaRegistryUser,
            password: schemaRegistryPassword
          }
        }

        core.info(
          'Using SASL authentication (SCRAM-SHA-512) for Schema Registry'
        )
      }

      clientConfig = config
    }

    // Execute the appropriate action
    switch (action) {
      case 'validate':
        await validateSchema(resolvedSchemaPath)
        break

      case 'check':
        await checkSchema(resolvedSchemaPath, subject, clientConfig!)
        break

      case 'apply':
        await applySchema(resolvedSchemaPath, subject, clientConfig!)
        break
    }

    core.info(`✅ ${action} action completed successfully`)
  } catch (error) {
    if (error instanceof Error) {
      core.setFailed(error.message)
    } else {
      core.setFailed(String(error))
    }
  }
}
