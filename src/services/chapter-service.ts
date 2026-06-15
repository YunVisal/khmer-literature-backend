import { retrieveChapterById, retrivePreviousChapter, retriveNextChapter } from "../repositories/chapter-repository.js";

const getChapterDetail = async (chapterId: string) => {
    const chapter = await retrieveChapterById(chapterId);
    if (!chapter) {
        return null;
    }

    const previousChapter = await retrivePreviousChapter(chapter.bookId, chapter.sortOrder);
    const nextChapter = await retriveNextChapter(chapter.bookId, chapter.sortOrder);
    return {
        ...chapter,
        pagination: {
            previous: previousChapter,
            next: nextChapter
        }
    }
};

export { getChapterDetail }