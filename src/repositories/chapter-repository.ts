import { prisma } from '../libs/prisma.js';

const retrieveAllChapters = (bookId: string) => prisma.chapter.findMany({
    where: { bookId },
    select: { id: true, title: true, sortOrder: true },
    orderBy: { sortOrder: "asc" }
})

const retrieveChapterById = (chapterId: string) => prisma.chapter.findFirst({
    where: { id: chapterId },
    select: { id: true, title: true, sortOrder: true, content: true }
});

export { retrieveAllChapters, retrieveChapterById }