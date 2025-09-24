// Global setup for integration tests
import 'reflect-metadata';

// Increase timeout for integration tests that use testcontainers
jest.setTimeout(60000);

// Environment variables for tests
process.env.NODE_ENV = 'test';

// Disable Docker credential store for testcontainers
process.env.TESTCONTAINERS_DOCKER_DISABLE_CREDENTIAL_STORE = 'true';
process.env.TESTCONTAINERS_DOCKER_CLIENT_STRATEGY = 'org.testcontainers.dockerclient.UnixSocketClientProviderStrategy';
process.env.DOCKER_CONFIG = '';