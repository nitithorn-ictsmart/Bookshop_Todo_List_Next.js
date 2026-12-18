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
  year?: number; // ปีที่พิมพ์ ตรงเป๊ะ
  q?: string; // ค้นรวม: title / author / publisher / isbn / ปี (OR)
}
