const parsePage = require('./paging');

// Sends one page as a plain array, newest first. The total goes in a header.
const sendPage = async (req, res, model, filter, { sort = { _id: -1 }, populate, select, map = (row) => row } = {}) => {
  const { skip, limit } = parsePage(req.query);
  const query = model.find(filter).sort(sort).skip(skip).limit(limit).lean();
  if (select) query.select(select);
  for (const path of populate ?? []) query.populate(path);
  const [rows, total] = await Promise.all([query, model.countDocuments(filter)]);
  res.set('X-Total-Count', String(total)).json(rows.map(map));
};

module.exports = sendPage;
