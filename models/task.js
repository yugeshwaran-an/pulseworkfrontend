const { getClient } = require("../db/supabaseClient");

const taskColumns =
  "id,title,description,priority,status,assigned_to,assigned_by";
const taskColumnsWithAssignee =
  `${taskColumns},assignee:app_users!tasks_assigned_to_fkey(id,name,email)`;

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const fromRow = (row, includeAssignee = false) => ({
  _id: row.id,
  title: row.title,
  description: row.description,
  priority: row.priority,
  status: row.status,
  assignedTo: includeAssignee
    ? row.assignee
      ? {
          _id: row.assignee.id,
          name: row.assignee.name,
          email: row.assignee.email,
        }
      : null
    : row.assigned_to,
  ...(row.assigned_by ? { assignedBy: row.assigned_by } : {}),
});

exports.create = async ({ title, description, priority, assignedTo }) => {
  const row = unwrap(
    await getClient()
      .from("tasks")
      .insert({
        title,
        description,
        priority,
        assigned_to: assignedTo,
      })
      .select(taskColumns)
      .single(),
  );
  return fromRow(row);
};

exports.findForUser = async ({ assignedTo, status, limit } = {}) => {
  let query = getClient()
    .from("tasks")
    .select(taskColumnsWithAssignee)
    .order("created_at", { ascending: false });

  if (assignedTo) query = query.eq("assigned_to", assignedTo);
  if (status) query = query.eq("status", status);
  if (limit) query = query.limit(limit);

  const rows = unwrap(await query);
  return rows.map((row) => fromRow(row, true));
};

exports.deleteById = async (id) => {
  const row = unwrap(
    await getClient()
      .from("tasks")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle(),
  );
  return row ? { _id: row.id } : null;
};

exports.getStats = async ({ assignedTo } = {}) => {
  const countTasks = async (status) => {
    let query = getClient().from("tasks").select("id", {
      count: "exact",
      head: true,
    });
    if (assignedTo) query = query.eq("assigned_to", assignedTo);
    if (status) query = query.eq("status", status);

    const { count, error } = await query;
    if (error) throw error;
    return count || 0;
  };

  const [
    totalTasks,
    totalPendingTasks,
    totalInProgressTasks,
    totalCompletedTasks,
  ] = await Promise.all([
    countTasks(),
    countTasks("pending"),
    countTasks("in-progress"),
    countTasks("completed"),
  ]);

  return {
    totalTasks,
    totalPendingTasks,
    totalInProgressTasks,
    totalCompletedTasks,
  };
};
