-- ข้อมูลตัวอย่าง (สมมติ ไม่ใช่หนังสือจริง) รันซ้ำได้: ข้ามแถวที่ ISBN ซ้ำ
INSERT INTO books (isbn, title, author, publisher, publish_year) VALUES
  ('9786161000011', 'ลมหนาวที่บ้านริมน้ำ', 'สมชาย ใจดี', 'สำนักพิมพ์ดอกหญ้า', 2018),
  ('9786161000028', 'เงาในหมู่บ้านเก่า', 'สมชาย ใจดี', 'สำนักพิมพ์ใบไม้', 2020),
  ('9786161000035', 'ทางสายฝุ่น', 'สมชาย ใจดี', 'สำนักพิมพ์ดอกหญ้า', 2022),
  ('9786161000042', 'Learning TypeScript the Easy Way', 'Anna Brooks', 'Greenleaf Press', 2019),
  ('9786161000059', 'Practical PostgreSQL', 'Anna Brooks', 'Greenleaf Press', 2021),
  ('9786161000066', 'APIs in Action', 'Anna Brooks', 'Northwind Books', 2023),
  ('9786161000073', 'ดวงดาวของนักเดินทาง', 'วิภาวดี รุ่งเรือง', 'สำนักพิมพ์ใบไม้', 2016),
  ('9786161000080', 'จดหมายถึงฤดูร้อน', 'วิภาวดี รุ่งเรือง', 'สำนักพิมพ์ดอกหญ้า', 2019),
  ('9786161000097', 'บ้านหลังสุดท้ายริมทะเล', 'วิภาวดี รุ่งเรือง', 'สำนักพิมพ์ใบไม้', 2024),
  ('9786161000103', 'The Quiet Algorithm', 'Daniel Reed', 'Northwind Books', 2017),
  ('9786161000110', 'Data Stories', 'Daniel Reed', 'Greenleaf Press', 2020),
  ('9786161000127', 'Thinking in Systems Design', 'Daniel Reed', 'Northwind Books', 2022)
ON CONFLICT (isbn) DO NOTHING;
