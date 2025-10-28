export default async function globalTeardown(): Promise<void> {
  console.log('\n🛑 Stopping Docker Compose environment...')

  if (global.__DOCKER_ENVIRONMENT__) {
    await global.__DOCKER_ENVIRONMENT__.down()
    console.log('✅ Docker Compose environment stopped')
  }
}
