export const openApiDocument = {
  openapi: '3.1.0',
  info: { title: 'CrediCV API', version: '1.0.0', description: 'Phase 1 account and session API.' },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: { Envelope: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object' }, requestId: { type: 'string' } } } },
  },
  paths: {
    '/health': { get: { summary: 'Liveness check', responses: { '200': { description: 'API is running.' } } } },
    '/health/ready': { get: { summary: 'Database readiness check', responses: { '200': { description: 'Database is connected.' }, '500': { description: 'Database is unavailable.' } } } },
    '/auth/register': { post: { summary: 'Register a student or recruiter account', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['firstName', 'lastName', 'email', 'accountType', 'password', 'acceptedTerms'], properties: { firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string', format: 'email' }, accountType: { type: 'string', enum: ['STUDENT', 'RECRUITER'] }, password: { type: 'string', minLength: 12 }, acceptedTerms: { type: 'boolean', const: true } } } } } }, responses: { '201': { description: 'Account created; verification email sent.' }, '400': { description: 'Invalid input.' }, '409': { description: 'Email already registered.' } } } },
    '/auth/login': { post: { summary: 'Sign in and set refresh cookie', responses: { '200': { description: 'Access token and account returned; refresh token set as HttpOnly cookie.' }, '401': { description: 'Invalid credentials.' }, '403': { description: 'Account is not active.' } } } },
    '/auth/refresh': { post: { summary: 'Rotate refresh cookie', responses: { '200': { description: 'New access token and rotated cookie.' }, '401': { description: 'Invalid, expired, or reused refresh token.' } } } },
    '/auth/logout': { post: { summary: 'Revoke current refresh session', responses: { '200': { description: 'Signed out.' } } } },
    '/auth/logout-all': { post: { summary: 'Revoke all refresh sessions', security: [{ bearerAuth: [] }], responses: { '200': { description: 'All sessions revoked.' }, '401': { description: 'Authentication required.' } } } },
    '/auth/verify-email': { post: { summary: 'Consume email verification token', responses: { '200': { description: 'Email verified.' }, '400': { description: 'Token invalid or expired.' } } } },
    '/auth/resend-verification': { post: { summary: 'Resend verification instructions', responses: { '200': { description: 'Generic confirmation.' } } } },
    '/auth/forgot-password': { post: { summary: 'Request password reset', responses: { '200': { description: 'Generic confirmation.' } } } },
    '/auth/reset-password': { post: { summary: 'Consume password reset token', responses: { '200': { description: 'Password reset.' }, '400': { description: 'Token invalid or expired.' } } } },
    '/auth/change-password': { post: { summary: 'Change password', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Password changed and sessions revoked.' }, '401': { description: 'Authentication required.' } } } },
    '/auth/me': { get: { summary: 'Get current account', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Current account profile.' }, '401': { description: 'Authentication required.' } } } },
  },
} as const;
