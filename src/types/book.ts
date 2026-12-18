export interface Book {
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  publish_year: number;
}

export interface BookFilter {
  author?: string;
  publisher?: string;
}
