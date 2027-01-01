// The rooms of the stacks: Gutenberg subjects sorted into aisles a person
// would walk down in a real library.

export type Room = { id: string; name: string; aisle: string; blurb: string; match: RegExp };

export const ROOMS: Room[] = [
  { id: "gothic", name: "Gothic", aisle: "Gothic nights", blurb: "The candle-lit corner", match: /gothic|horror|vampire|monster|ghost|supernatural/i },
  { id: "romance", name: "Romance", aisle: "Love and manners", blurb: "Balls, letters and misunderstandings", match: /love stories|courtship|romance|man-woman relationships/i },
  { id: "mystery", name: "Mystery", aisle: "Case files", blurb: "Detectives and locked rooms", match: /detective|mystery|crime/i },
  { id: "adventure", name: "Adventure", aisle: "Great voyages", blurb: "Maps and sea air", match: /adventure|sea stories|voyages|travel|whaling|islands/i },
  { id: "scifi", name: "Science fiction", aisle: "Far futures", blurb: "Machines, time and other worlds", match: /science fiction|time travel|fantasy/i },
  { id: "children", name: "Children's", aisle: "The children's corner", blurb: "Rabbit holes welcome", match: /juvenile|children|fairy tales|nursery/i },
  { id: "drama", name: "Plays", aisle: "The stage door", blurb: "Plays to read aloud", match: /drama|tragedies|comedies|plays/i },
  { id: "poetry", name: "Poetry", aisle: "Poems by lamplight", blurb: "Short reads for late nights", match: /poetry|poems|sonnets|verse/i },
  { id: "philosophy", name: "Philosophy", aisle: "Big questions", blurb: "Small chairs, long thoughts", match: /philosophy|ethics|essays/i },
  { id: "fiction", name: "Fiction", aisle: "Novels", blurb: "The long, good stories", match: /fiction|novel/i },
];

/** The rooms a book belongs in, judged by its subjects. */
export function roomsFor(subjects: string[]): Room[] {
  const text = subjects.join(" | ");
  return ROOMS.filter((r) => r.match.test(text));
}

/** Aisles with the books in each, in the order of ROOMS, skipping empty ones. */
export function aisles<T extends { subjects: string[] }>(books: T[]): { room: Room; books: T[] }[] {
  return ROOMS.map((room) => ({ room, books: books.filter((b) => roomsFor(b.subjects).includes(room)) })).filter((a) => a.books.length > 0);
}

/** Case- and accent-insensitive match on title or author. */
export function matches(book: { title: string; authors: string[] }, q: string): boolean {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hay = norm(`${book.title} ${book.authors.join(" ")}`);
  return words.every((w) => hay.includes(w));
}
