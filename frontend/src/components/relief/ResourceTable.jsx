import Loader from "../common/Loader";

function ResourceTable({
  title,
  columns = [],
  rows = [],
  emptyMessage = "No resource records available.",
  loading = false,
}) {
  return (
    <section className="table-shell">
      {title && (
        <div className="table-heading">
          <h2 className="card-title">{title}</h2>
        </div>
      )}
      {loading && rows.length === 0 ? (
        <Loader message="Loading records from the backend..." />
      ) : rows.length === 0 ? (
        <div className="p-8 text-center text-sm text-[#756C70]">{emptyMessage}</div>
      ) : (
        <div className="table-scroll">
          <table className="resource-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id ?? index}>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {column.render
                        ? column.render(row[column.key], row)
                        : (row[column.key] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default ResourceTable;
