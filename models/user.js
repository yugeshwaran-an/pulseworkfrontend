const { getClient } = require("../db/supabaseClient");

const publicColumns = "id,email,name,role,status";

const fromRow = (row) => ({
  _id: row.id,
  email: row.email,
  name: row.name,
  role: row.role,
  status: row.status,
  ...(row.password_hash ? { password: row.password_hash } : {}),
});

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

exports.create = async ({ email, name, password, role = "user" }) => {
  const row = unwrap(
    await getClient()
      .from("app_users")
      .insert({
        email: email.trim().toLowerCase(),
        name: name.trim(),
        password_hash: password,
        role,
      })
      .select(publicColumns)
      .single(),
  );
  return fromRow(row);
};

exports.findByEmail = async (email, { includePassword = false } = {}) => {
  const columns = includePassword
    ? `${publicColumns},password_hash`
    : publicColumns;
  const row = unwrap(
    await getClient()
      .from("app_users")
      .select(columns)
      .eq("email", email.trim().toLowerCase())
      .maybeSingle(),
  );
  return row ? fromRow(row) : null;
};

exports.findById = async (id) => {
  const row = unwrap(
    await getClient()
      .from("app_users")
      .select(publicColumns)
      .eq("id", id)
      .maybeSingle(),
  );
  return row ? fromRow(row) : null;
};

exports.findFirstAdmin = async () => {
  const row = unwrap(
    await getClient()
      .from("app_users")
      .select(publicColumns)
      .eq("role", "admin")
      .limit(1)
      .maybeSingle(),
  );
  return row ? fromRow(row) : null;
};

exports.findAll = async () => {
  const rows = unwrap(
    await getClient()
      .from("app_users")
      .select(publicColumns)
      .order("created_at", { ascending: true }),
  );
  return rows.map(fromRow);
};

exports.setStatus = async (id, status) => {
  const row = unwrap(
    await getClient()
      .from("app_users")
      .update({ status })
      .eq("id", id)
      .select(publicColumns)
      .maybeSingle(),
  );
  return row ? fromRow(row) : null;
};

exports.deleteById = async (id) => {
  const row = unwrap(
    await getClient()
      .from("app_users")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle(),
  );
  return row ? { _id: row.id } : null;
};
