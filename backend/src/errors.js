export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const UNIQUE_MESSAGES = {
  departments_name_key: ['name', 'A department with this name already exists'],
  employees_username_key: ['username', 'This username is already taken'],
  employees_email_key: ['email', 'Another employee already uses this email'],
};

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, fields: err.fields });
  }
  if (err.code === '23505' && UNIQUE_MESSAGES[err.constraint]) {
    const [field, message] = UNIQUE_MESSAGES[err.constraint];
    return res.status(409).json({ error: message, fields: { [field]: message } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request is too large' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
}
