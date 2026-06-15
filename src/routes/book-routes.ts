import type { FastifyInstance, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';
import { getAllBooks, getBookDetail } from '../services/book-service.js';
import { Type, type Static } from '@sinclair/typebox';
import { BooksListSchema, BookWithChaptersSchema } from '../schemas/response-schemas.js';

const ParamsWithId = Type.Object({ id: Type.String({ format: 'uuid' }) });

const bookRoutes = (fastify: FastifyInstance, options: FastifyPluginOptions) => {
    fastify.get('/books', {
        schema: {
            tags: ['Books'],
            response: {
                200: BooksListSchema
            }
        }
    }, async () => {
        const books = await getAllBooks();
        return books;
    });

    fastify.get('/books/:id', {
        schema: {
            tags: ['Books'],
            params: ParamsWithId,
            response: {
                200: BookWithChaptersSchema,
                404: Type.Object({ message: Type.String() })
            }
        }
    }, async (request, reply) => {
        const { id } = request.params as Static<typeof ParamsWithId>;
        const data = await getBookDetail(id);
        if (!data) {
            return reply.notFound("Book not found!")
        }
        return data;
    })
}

export default bookRoutes;