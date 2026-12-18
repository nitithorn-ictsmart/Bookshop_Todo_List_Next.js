-- ISBN เก็บเป็นตัวเลขล้วน 13 หลัก (ไม่มีขีด)
CREATE TABLE IF NOT EXISTS books (
  isbn         CHAR(13) PRIMARY KEY CHECK (isbn ~ '^[0-9]{13}$'),
  title        VARCHAR(200) NOT NULL,
  author       VARCHAR(100) NOT NULL,
  publisher    VARCHAR(100) NOT NULL,
  publish_year SMALLINT NOT NULL CHECK (publish_year BETWEEN 1400 AND 2200)
);

CREATE INDEX IF NOT EXISTS idx_books_author ON books (author);
CREATE INDEX IF NOT EXISTS idx_books_publisher ON books (publisher);
