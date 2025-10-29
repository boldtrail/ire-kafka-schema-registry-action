import { DockerComposeEnvironment, Wait } from 'testcontainers'
import {
  SchemaRegistryClient,
  Compatibility
} from '@confluentinc/schemaregistry'
import * as path from 'path'
import * as fs from 'fs'

export default async function globalSetup(): Promise<void> {
  console.log('\n🚀 Starting Docker Compose environment for tests...')

  await new DockerComposeEnvironment(process.cwd(), 'docker-compose.test.yml')
    .withDefaultWaitStrategy(Wait.forHealthCheck())
    .up()

  console.log('✅ Docker Compose environment started')

  const client = new SchemaRegistryClient({
    baseURLs: ['http://localhost:8080/apis/ccompat/v7']
  })

  const testSubject = 'test-user-subject'

  await client.updateConfig(testSubject, {
    compatibility: Compatibility.BACKWARD
  })

  const baseSchemaPath = path.join(
    process.cwd(),
    '__tests__/fixtures/base-schema-v1.avsc'
  )
  const baseSchemaContent = fs.readFileSync(baseSchemaPath, 'utf8')

  await client.register(testSubject, {
    schemaType: 'AVRO',
    schema: baseSchemaContent
  })

  console.log(`✅ Base schema registered for subject: ${testSubject}`)
}
