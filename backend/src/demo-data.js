// Made-up people for demos. Emails use example.com and the phone numbers are not real.

const COLORS = ['#2F5FD0', '#B8336A', '#1E7F5C', '#C2570C', '#7447B8', '#0E7C8B', '#B3261E', '#6B6F12'];

// name, description, job titles, headcount
const DEPARTMENTS = [
  ['Engineering', 'Builds and runs the product', ['Software engineer', 'Senior software engineer', 'Engineering manager', 'Backend engineer'], 16],
  ['People', 'Hiring, onboarding and payroll', ['HR partner', 'HR manager', 'People coordinator'], 6],
  ['Finance', 'Budgets, invoices and accounts', ['Accountant', 'Finance manager', 'Financial analyst'], 6],
  ['Sales', 'New business and customer accounts', ['Account executive', 'Sales manager', 'Sales associate'], 12],
  ['Frontend Engineering', 'Web interfaces', ['Frontend engineer', 'Senior frontend engineer'], 8],
  ['Mobile Engineering', 'iOS and Android apps', ['Android engineer', 'iOS engineer'], 6],
  ['Platform Engineering', 'Shared tools and services for engineers', ['Platform engineer', 'Senior platform engineer'], 5],
  ['DevOps', 'Deployments and environments', ['DevOps engineer', 'Release engineer'], 5],
  ['Site Reliability', 'Uptime, monitoring and incidents', ['Site reliability engineer', 'Incident manager'], 4],
  ['Quality Assurance', 'Manual and automated testing', ['QA engineer', 'Test automation engineer'], 6],
  ['Information Security', 'Protects systems and data', ['Security engineer', 'Security analyst'], 4],
  ['IT Support', 'Laptops, accounts and access', ['IT support specialist', 'IT administrator'], 5],
  ['Data Engineering', 'Pipelines and the data warehouse', ['Data engineer', 'Senior data engineer'], 5],
  ['Data Science', 'Models and experiments', ['Data scientist', 'Machine learning engineer'], 5],
  ['Business Intelligence', 'Dashboards and reporting', ['BI analyst', 'BI developer'], 3],
  ['Artificial Intelligence', 'AI features and research', ['AI engineer', 'Research engineer'], 4],
  ['Product Management', 'Decides what gets built and why', ['Product manager', 'Senior product manager'], 5],
  ['Product Design', 'Interface and interaction design', ['Product designer', 'Senior product designer'], 4],
  ['User Research', 'Interviews and usability studies', ['User researcher', 'Research coordinator'], 2],
  ['Technical Writing', 'Product and developer documentation', ['Technical writer', 'Documentation lead'], 2],
  ['Architecture', 'Technical direction across teams', ['Solutions architect', 'Principal architect'], 2],
  ['Project Management', 'Plans and tracks delivery', ['Project manager', 'Scrum master'], 4],
  ['Marketing', 'Campaigns and brand awareness', ['Marketing manager', 'Marketing specialist'], 5],
  ['Content', 'Articles, video and social posts', ['Content writer', 'Content editor'], 3],
  ['Brand', 'Visual identity and voice', ['Brand manager', 'Graphic designer'], 2],
  ['Public Relations', 'Press and media', ['PR manager', 'PR specialist'], 2],
  ['Events', 'Conferences and company events', ['Event manager', 'Event coordinator'], 2],
  ['Growth', 'Sign-ups, activation and retention', ['Growth manager', 'Growth analyst'], 3],
  ['Customer Support', 'Answers customer questions', ['Support specialist', 'Support team lead'], 10],
  ['Customer Success', 'Helps customers get results', ['Customer success manager', 'Onboarding specialist'], 5],
  ['Inside Sales', 'Sells by phone and email', ['Inside sales representative', 'Inside sales lead'], 4],
  ['Partnerships', 'Resellers and technology partners', ['Partnership manager', 'Partner coordinator'], 2],
  ['Sales Operations', 'Sales tools, targets and forecasts', ['Sales operations analyst', 'CRM administrator'], 2],
  ['Talent Acquisition', 'Finds and interviews candidates', ['Recruiter', 'Technical recruiter'], 4],
  ['Learning and Development', 'Training and career growth', ['Training specialist', 'Learning manager'], 2],
  ['Compensation and Benefits', 'Pay bands and employee benefits', ['Compensation analyst', 'Benefits manager'], 2],
  ['Payroll', 'Pays everyone on time', ['Payroll specialist', 'Payroll manager'], 2],
  ['Accounts Payable', 'Pays supplier invoices', ['Accounts payable clerk', 'Accounts payable lead'], 2],
  ['Accounts Receivable', 'Collects customer payments', ['Accounts receivable clerk', 'Credit controller'], 2],
  ['Tax', 'Filings and tax planning', ['Tax analyst', 'Tax manager'], 2],
  ['Internal Audit', 'Checks controls and processes', ['Internal auditor', 'Audit manager'], 2],
  ['Legal', 'Contracts and legal advice', ['Legal counsel', 'Paralegal'], 2],
  ['Compliance', 'Policies and regulations', ['Compliance officer', 'Compliance analyst'], 2],
  ['Risk Management', 'Finds and reduces business risk', ['Risk analyst', 'Risk manager'], 2],
  ['Procurement', 'Buys goods and services', ['Procurement specialist', 'Procurement manager'], 2],
  ['Logistics', 'Shipping and deliveries', ['Logistics coordinator', 'Logistics manager'], 3],
  ['Warehouse', 'Stock and storage', ['Warehouse associate', 'Warehouse supervisor'], 4],
  ['Facilities', 'Offices and maintenance', ['Facilities manager', 'Maintenance technician'], 2],
  ['Administration', 'Front desk and office support', ['Office administrator', 'Executive assistant'], 3],
  ['Strategy', 'Long-term plans and new markets', ['Strategy analyst', 'Strategy manager'], 3],
];

const FIRST = ['Aarav', 'Diya', 'Vihaan', 'Ananya', 'Arjun', 'Isha', 'Kabir', 'Meera', 'Rohan', 'Priya',
  'Aditya', 'Sneha', 'Karan', 'Pooja', 'Nikhil', 'Riya', 'Siddharth', 'Kavya', 'Manish', 'Neha',
  'Rahul', 'Tanvi', 'Varun', 'Shreya', 'Imran', 'Ayesha', 'Joseph', 'Maria', 'Harpreet', 'Simran',
  'Vikram', 'Lakshmi', 'Suresh', 'Divya', 'Farhan', 'Zoya', 'Daniel', 'Grace', 'Gaurav', 'Nandini'];
const LAST = ['Sharma', 'Verma', 'Iyer', 'Nair', 'Reddy', 'Patel', 'Mehta', 'Gupta', 'Kapoor', 'Joshi',
  'Kulkarni', 'Desai', 'Bose', 'Chatterjee', 'Das', 'Khan', 'Fernandes', 'Thomas', 'Gill', 'Menon',
  'Rao', 'Mishra', 'Pillai', 'Shetty', 'Saxena', 'Bhat', 'Chopra', 'Dutta', 'Naidu'];

export const departments = DEPARTMENTS.map(([name, description], i) => ({
  name, description, color: COLORS[i % COLORS.length],
}));

const DAY = 86_400_000;
const FIRST_JOINING_DAY = Date.UTC(2018, 0, 8);

const seats = DEPARTMENTS.flatMap(([department, , titles, headcount]) =>
  Array.from({ length: headcount }, (_, i) => ({ department, jobTitle: titles[i % titles.length] })));

// The same input always gives the same people, so the data can be tested and rebuilt.
export const employees = seats.map(({ department, jobTitle }, i) => {
  const firstName = FIRST[i % FIRST.length];
  const lastName = LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length];
  const username = `${firstName}.${lastName}`.toLowerCase();
  const joinsSoon = i % 25 === 12;
  const joined = joinsSoon
    ? Date.UTC(2027, 1, 1) + (i % 28) * DAY
    : FIRST_JOINING_DAY + ((i * 1237) % 3200) * DAY;
  return {
    firstName, lastName, username,
    email: `${username}@example.com`,
    phone: `+91 00000 ${String(i + 1).padStart(5, '0')}`,
    jobTitle, department,
    joiningDate: new Date(joined).toISOString().slice(0, 10),
    status: !joinsSoon && i % 17 === 5 ? 'left' : 'active',
  };
});
