USE personal_portfolio;

INSERT INTO projects (title, description, technologies, icon, url, sort_order)
SELECT seed.title, seed.description, seed.technologies, seed.icon, seed.url, seed.sort_order
FROM (
  SELECT
    'Academic Records Database System' AS title,
    'A capstone project focused on secure academic records management and automatic archiving for Talisay Integrated School.' AS description,
    'Stack not specified' AS technologies,
    'ACAD' AS icon,
    NULL AS url,
    5 AS sort_order
  UNION ALL SELECT
    'Simple CRUD Demo' AS title,
    'A PHP and MySQL application demonstrating Create, Read, Update, and Delete operations.' AS description,
    'PHP, Node.js, MySQL' AS technologies,
    'CRUD' AS icon,
    '/apps/crud-demo/' AS url,
    10 AS sort_order
  UNION ALL SELECT
    'Student Profile System',
    'A profile form that validates sample input and displays a preview without storing it in a database.',
    'HTML, JavaScript',
    'STU',
    '/apps/student-profile/',
    20
  UNION ALL SELECT
    'Student Enrollment System',
    'A read-only enrollment dashboard preview with fictional student, course, and enrollment records.',
    'Stack not specified',
    'ENRL',
    '/apps/student-management/',
    25
  UNION ALL SELECT
    'Online Shopping System',
    'A retail operations dashboard concept with sections for products, categories, suppliers, orders, sales trends, and reviews.',
    'Firebase',
    'SHOP',
    'https://onlineshopping-git-master-chinees-projects-9f093cc0.vercel.app/',
    30
  UNION ALL SELECT
    'Firebase CRUD Demo',
    'A database application demonstrating Create, Read, Update, and Delete operations using Firebase.',
    'Firebase',
    'FIRE',
    NULL,
    40
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM projects existing WHERE existing.title = seed.title
);

UPDATE projects
SET url = '/apps/crud-demo/',
    technologies = 'PHP, Node.js, MySQL'
WHERE title = 'Simple CRUD Demo';

UPDATE projects
SET url = '/apps/student-profile/',
    description = 'A profile form that validates sample input and displays a preview without storing it in a database.',
    technologies = 'HTML, JavaScript'
WHERE title = 'Student Profile System';

UPDATE projects
SET url = '/apps/student-management/',
    description = 'A read-only enrollment dashboard preview with fictional student, course, and enrollment records.'
WHERE title = 'Student Enrollment System';

UPDATE projects
SET technologies = 'Firebase',
    url = 'https://onlineshopping-git-master-chinees-projects-9f093cc0.vercel.app/'
WHERE title = 'Online Shopping System';
