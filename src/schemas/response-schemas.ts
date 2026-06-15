import { Type, type Static } from '@sinclair/typebox';

// Base Book Schema
export const BookSchema = Type.Object({
    id: Type.String({ format: 'uuid' }),
    title: Type.String(),
    author: Type.String(),
    summary: Type.String(),
    readingTime: Type.Integer(),
    bookCoverUrl: Type.String(),
});

// Base Chapter Schema
export const ChapterSchema = Type.Object({
    id: Type.String({ format: 'uuid' }),
    bookId: Type.String({ format: 'uuid' }),
    title: Type.String(),
    content: Type.String(),
    sortOrder: Type.Integer(),
});

// Chapter with pagination navigation
export const ChapterWithPaginationSchema = Type.Object({
    id: Type.String({ format: 'uuid' }),
    bookId: Type.String({ format: 'uuid' }),
    title: Type.String(),
    content: Type.String(),
    sortOrder: Type.Integer(),
    pagination: Type.Object({
        previous: Type.Optional(Type.Object({
            id: Type.String({ format: 'uuid' }),
            title: Type.String(),
        })),
        next: Type.Optional(Type.Object({
            id: Type.String({ format: 'uuid' }),
            title: Type.String(),
        }))
    })
});

// Book with chapters
export const BookWithChaptersSchema = Type.Object({
    id: Type.String({ format: 'uuid' }),
    title: Type.String(),
    author: Type.String(),
    summary: Type.String(),
    readingTime: Type.Integer(),
    bookCoverUrl: Type.String(),
    chapters: Type.Array(ChapterSchema)
});

// List of books response
export const BooksListSchema = Type.Array(BookSchema);

// Type exports for TypeScript usage
export type Book = Static<typeof BookSchema>;
export type Chapter = Static<typeof ChapterSchema>;
export type ChapterWithPagination = Static<typeof ChapterWithPaginationSchema>;
export type BookWithChapters = Static<typeof BookWithChaptersSchema>;
export type BooksList = Static<typeof BooksListSchema>;
