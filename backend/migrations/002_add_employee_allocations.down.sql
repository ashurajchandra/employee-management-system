-- Undoes 002. The old column can only hold one department at 100%, so stop if that would lose data.
LOCK TABLE employees IN SHARE ROW EXCLUSIVE MODE;

DO $$
DECLARE
  affected INTEGER;
BEGIN
  SELECT count(*) INTO affected
  FROM employees e
  WHERE NOT EXISTS (
    SELECT 1 FROM employee_allocations a
    WHERE a.employee_id = e.id AND a.department_id = e.department_id AND a.percentage = 100
  );
  IF affected > 0 THEN
    RAISE EXCEPTION '% employees have allocations the old table cannot hold. Nothing was changed.', affected;
  END IF;
END $$;

DROP TRIGGER sync_allocation_from_department ON employees;
DROP TABLE employee_allocations;
DROP FUNCTION sync_allocation_from_department();
DROP FUNCTION check_allocation_total();
