const sortFields = {
  createdAt: "created_at",
  title: "title",
  status: "status"
};

const requestedSort = ctx.query.sort ?? "createdAt";
const sortColumn = sortFields[requestedSort];

if (!sortColumn) {
  ctx.status = 400;
  ctx.body = {
    error: {
      code: "INVALID_QUERY",
      message: "Unsupported sort field"
    }
  };
  return;
}
