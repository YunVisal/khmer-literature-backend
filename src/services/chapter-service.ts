import { retrieveChapterById } from "../repositories/chapter-repository.js";

const getChapterDetail = (chapterId: string) => retrieveChapterById(chapterId);

export { getChapterDetail }