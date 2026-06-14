import { retrieveAllBooks, retrieveBookById } from "../repositories/book-repository.js";
import { retrieveAllChapters } from "../repositories/chapter-repository.js";

const getAllBooks = () => retrieveAllBooks();

const getBookDetail = async (bookId: string) => {
    const book = await retrieveBookById(bookId);
    console.log(book)
    if (!book) return null;

    const chapters = await retrieveAllChapters(bookId);
    return { ...book, chapters }
}

export { getAllBooks, getBookDetail }