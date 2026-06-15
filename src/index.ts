import Fastify from 'fastify'
import sensible from '@fastify/sensible'
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import bookRoutes from './routes/book-routes.js';
import chapterRoutes from './routes/chapter-routes.js';

const fastify = Fastify({
    logger: true
})

fastify.register(sensible)

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
fastify.register(cors, {
    origin: allowedOrigins.length > 0 ? allowedOrigins : false
});

fastify.get('/', async function handler(request, reply) {
    return { hello: 'world' }
});

fastify.register(swagger, {
    openapi: {
        info: {
            title: 'Khmer Literature API',
            description: 'Automated documentation for the Khmer Literature API',
            version: '1.0.0'
        },
        components: {
            securitySchemes: {}
        }
    }
});

fastify.register(swaggerUi, {
    routePrefix: '/docs', // Access documentation page at http://localhost:3000/docs
    uiConfig: {
        docExpansion: 'list',
        deepLinking: false
    }
});

fastify.register(bookRoutes, { prefix: '/api' });
fastify.register(chapterRoutes, { prefix: '/api' })

const start = async () => {
    try {

        await fastify.listen({ port: 3001 })
    } catch (err) {
        fastify.log.error(err)
        process.exit(1)
    }
}
start()