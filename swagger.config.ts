export default {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'Delaware Shopfloor API',
        version: '1.0.0',
        description: 'Comprehensive API documentation for the Delaware Shopfloor API',
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT',
        },
      },
      servers: [
        {
          url: 'http://localhost:9000',
          description: 'Development server',
        },
      ],
    },
    apis: ['./src/rest/*.ts'], 
  };
  