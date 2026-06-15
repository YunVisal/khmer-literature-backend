import type { FastifyInstance, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';
import { Type, type Static } from '@sinclair/typebox';
import { getChapterDetail } from '../services/chapter-service.js';
import { ChapterWithPaginationSchema } from '../schemas/response-schemas.js';

const ParamsWithId = Type.Object({ id: Type.String({ format: 'uuid' }) });

const chapterRoutes = (fastify: FastifyInstance, options: FastifyPluginOptions) => {
    fastify.get('/chapters/:id', {
        schema: {
            tags: ['Chapters'],
            params: ParamsWithId,
            response: {
                200: ChapterWithPaginationSchema,
                404: Type.Object({ message: Type.String() })
            }
        }
    }, async (request, reply) => {
        const { id } = request.params as Static<typeof ParamsWithId>;
        const chapter = await getChapterDetail(id);
        if (!chapter) {
            return reply.notFound("Chapter not found!");
        }
        return chapter;
    })
}

export default chapterRoutes;