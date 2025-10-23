import { DockerComposeEnvironment, Wait } from 'testcontainers'
import type { StartedDockerComposeEnvironment } from 'testcontainers'
import {
  SchemaRegistryClient,
  Compatibility
} from '@confluentinc/schemaregistry'
import * as path from 'path'
import * as fs from 'fs'

declare global {
  var __DOCKER_ENVIRONMENT__: StartedDockerComposeEnvironment | undefined
  var __SCHEMA_REGISTRY_URL__: string
  var __TEST_SUBJECT__: string
}

export default async function globalSetup(): Promise<void> {
  console.log('\n🚀 Starting Docker Compose environment for tests...')

  const environment = await new DockerComposeEnvironment(
    process.cwd(),
    'docker-compose.test.yml'
  )
    .withDefaultWaitStrategy(Wait.forHealthCheck())
    .up()

  global.__DOCKER_ENVIRONMENT__ = environment
  global.__SCHEMA_REGISTRY_URL__ = 'http://localhost:8080/apis/ccompat/v7'
  global.__TEST_SUBJECT__ = 'test-user-subject'

  console.log('✅ Docker Compose environment started')
  console.log(`📡 Schema Registry URL: ${global.__SCHEMA_REGISTRY_URL__}`)

  const client = new SchemaRegistryClient({
    baseURLs: [global.__SCHEMA_REGISTRY_URL__]
  })

  await client.updateConfig(global.__TEST_SUBJECT__, {
    compatibility: Compatibility.BACKWARD
  })

  const baseSchemaPath = path.join(
    process.cwd(),
    '__tests__/fixtures/base-schema-v1.avsc'
  )
  const baseSchemaContent = fs.readFileSync(baseSchemaPath, 'utf8')

  await client.register(global.__TEST_SUBJECT__, {
    schemaType: 'AVRO',
    schema: baseSchemaContent
  })

  console.log(
    `✅ Base schema registered for subject: ${global.__TEST_SUBJECT__}`
  )
}
