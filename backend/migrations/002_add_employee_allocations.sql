-- Expand: an employee can be allocated to several departments, up to 100% in total.
-- employees.department_id stays for now, so the previous API version keeps working.

-- Hold off writes (reads continue) so no change is missed between the backfill and the trigger.
LOCK TABLE employees IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE employee_allocations (
  employee_id   INTEGER  NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
  department_id INTEGER  NOT NULL REFERENCES departments (id) ON DELETE RESTRICT,
  percentage    SMALLINT NOT NULL CHECK (percentage BETWEEN 1 AND 100),
  PRIMARY KEY (employee_id, department_id)
);
CREATE INDEX employee_allocations_department_idx ON employee_allocations (department_id);

-- A CHECK only sees one row, so the total needs a trigger. It runs at commit, which lets
-- a transaction move percentages around freely. The row lock makes parallel edits take turns.
CREATE FUNCTION check_allocation_total() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  total INTEGER;
BEGIN
  PERFORM 1 FROM employees WHERE id = NEW.employee_id FOR UPDATE;
  SELECT sum(percentage) INTO total FROM employee_allocations WHERE employee_id = NEW.employee_id;
  IF total > 100 THEN
    RAISE EXCEPTION 'Employee % is allocated %, more than 100', NEW.employee_id, total
      USING ERRCODE = 'check_violation', CONSTRAINT = 'employee_allocations_total';
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER employee_allocations_total
  AFTER INSERT OR UPDATE ON employee_allocations
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_allocation_total();

-- Temporary. The previous API version only sets department_id; mirror that as 100%.
-- The new version writes department_id first and then the real allocations, so it wins.
CREATE FUNCTION sync_allocation_from_department() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.department_id IS NOT DISTINCT FROM OLD.department_id THEN
    RETURN NULL;
  END IF;
  DELETE FROM employee_allocations WHERE employee_id = NEW.id;
  INSERT INTO employee_allocations VALUES (NEW.id, NEW.department_id, 100);
  RETURN NULL;
END $$;

CREATE TRIGGER sync_allocation_from_department
  AFTER INSERT OR UPDATE OF department_id ON employees
  FOR EACH ROW EXECUTE FUNCTION sync_allocation_from_department();

-- Migrate: everyone is 100% in the department they have today.
INSERT INTO employee_allocations (employee_id, department_id, percentage)
SELECT id, department_id, 100 FROM employees;

-- Prove it before committing. Any mismatch undoes the whole migration.
DO $$
DECLARE
  wrong INTEGER;
BEGIN
  SELECT count(*) INTO wrong
  FROM employees e
  LEFT JOIN employee_allocations a
    ON a.employee_id = e.id AND a.department_id = e.department_id AND a.percentage = 100
  WHERE a.employee_id IS NULL;
  IF wrong > 0 THEN
    RAISE EXCEPTION '% employees were not migrated', wrong;
  END IF;
END $$;
