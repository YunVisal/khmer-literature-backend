import { prisma } from '../libs/prisma.js';

const retrieveAllChapters = (bookId: string) => prisma.chapter.findMany({
    where: { bookId },
    select: { id: true, title: true, sortOrder: true },
    orderBy: { sortOrder: "asc" }
})

const retrieveChapterById = (chapterId: string) => prisma.chapter.findFirst({
    where: { id: chapterId },
    select: { id: true, bookId: true, title: true, sortOrder: true, content: true }
});

const retrivePreviousChapter = (bookId: string, sortOrder: number) => prisma.chapter.findFirst({
    where: { bookId, sortOrder: { lt: sortOrder } },
    select: { id: true, title: true }
})

const retriveNextChapter = (bookId: string, sortOrder: number) => prisma.chapter.findFirst({
    where: { bookId, sortOrder: { gt: sortOrder } },
    select: { id: true, title: true }
})

export { retrieveAllChapters, retrieveChapterById, retrivePreviousChapter, retriveNextChapter }