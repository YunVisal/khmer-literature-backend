import { prisma } from '../libs/prisma.js';

const retrieveAllBooks = () => prisma.book.findMany({
    select: { id: true, title: true, author: true, summary: true, readingTime: true, bookCoverUrl: true }
});

const retrieveBookById = (id: string) => prisma.book.findFirst({
    where: { id },
    select: { id: true, title: true, author: true, summary: true, readingTime: true, bookCoverUrl: true }
});

export { retrieveAllBooks, retrieveBookById }