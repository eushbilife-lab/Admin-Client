export const getRoleStatus = (userRole: string, status: any) => {
  if ((userRole === "admin" || userRole === "super-admin") && status === "draft") return "draft";
  if (
    userRole === "data_author" ||
    userRole === "data-author" ||
    userRole === "data_entry" ||
    userRole === "data-entry" ||
    ((userRole === "admin" || userRole === "super-admin") && status === "pending")
  )
    return "pending";
  return status === true ? "active" : "inactive";
};
