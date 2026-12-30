# Release: employees in several departments

An employee can now be allocated to one or more departments. Each allocation has a whole percentage from 1 to 100, and an employee's total can be at most 100%. There is no main department and no history of past allocations.

The change ships in small steps (expand, migrate, contract), so the old and new versions can run at the same time and each step can be rolled back.

## 1. API and migration (branch `allocations-api`)

1. Merge to `main`. Render builds the API and starts it next to the old one.
2. On start, the API applies `002_add_employee_allocations`, then begins serving. If the migration fails, it is undone completely, the new version doesn't start, and the old one keeps serving.
3. Check the database with the queries below.

**Roll back:** redeploy the previous version in Render. Leave the database as it is: the old version works with the new table, and a trigger keeps that table correct.

## 2. Website (branch `allocations-web`)

Merge only once step 1 is live. The new website needs the new API.

**Roll back:** redeploy the previous website in Render. If both must go back, roll back the website first.

Once people have split allocations, the previous version shows only the largest one. Changing the department there replaces the split with 100% in the new department. Other edits keep the split.

## 3. Watch for a few days

Both queries should return 0.

```sql
-- Employees over 100% or with no allocation
SELECT count(*) FROM employees e
WHERE (SELECT coalesce(sum(percentage), 0) FROM employee_allocations WHERE employee_id = e.id) NOT BETWEEN 1 AND 100;

-- Employees whose old column is not one of their allocations
SELECT count(*) FROM employees e
WHERE NOT EXISTS (SELECT 1 FROM employee_allocations a
                  WHERE a.employee_id = e.id AND a.department_id = e.department_id);
```

## 4. Clean up (two later releases)

Dropping the column while a running version still writes to it would break that version, so this takes two deploys.

**Release A** stops using the column. Migration:

```sql
DROP TRIGGER sync_allocation_from_department ON employees;
DROP FUNCTION sync_allocation_from_department();
ALTER TABLE employees ALTER COLUMN department_id DROP NOT NULL;
```

In the same release, remove `department_id` from the writes in `routes/employees.js`, have `seed.js` insert allocations directly, and drop `department` and `departmentId` from the API.

The version from step 1 still writes both places itself, so it is safe next to this. The version from before step 1 is not: from here on, don't roll back past step 1.

**Release B** removes it. Take a database backup first, because this can't be undone. Migration:

```sql
ALTER TABLE employees DROP COLUMN department_id;
```
