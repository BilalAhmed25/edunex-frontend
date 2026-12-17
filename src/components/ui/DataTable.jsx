import React, { useMemo } from "react";
import { useTable, useSortBy, useGlobalFilter, usePagination, useRowSelect } from "react-table";
import Icon from "@/components/ui/Icon";

const GlobalFilter = ({ filter, setFilter }) => {
    const [value, setValue] = React.useState(filter);

    const onChange = (e) => {
        const val = e.target.value;
        setValue(val);
        setFilter(val || undefined);
    };

    const clear = () => {
        setValue("");
        setFilter(undefined);
    };

    return (
        <div className="relative w-full sm:w-64">
            <div className="absolute inset-y-0 left-0 ps-3 flex items-center pointer-events-none">
                <Icon icon="ph:magnifying-glass" className="text-slate-400 text-sm" />
            </div>
            <input
                type="text"
                value={value || ""}
                onChange={onChange}
                placeholder="Search..."
                className="block w-full h-9 rounded-lg border border-slate-200 dark:border-[#2f3336] ps-9 pe-8 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 bg-white dark:bg-[#111111] transition-colors text-xs outline-none"
            />
            {value && (
                <button
                    type="button"
                    onClick={clear}
                    className="absolute inset-y-0 right-0 pe-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title="Clear search"
                >
                    <Icon icon="ph:x" className="text-xs" />
                </button>
            )}
        </div>
    );
};

const DataTable = ({
    columns,
    data,
    title,
    pageSize: initialPageSize = 10,
    showSearch = true,
    actionButton,
    className = "",
}) => {
    const memoColumns = useMemo(() => columns || [], [columns]);
    const memoData = useMemo(() => data || [], [data]);

    const tableInstance = useTable(
        {
            columns: memoColumns,
            data: memoData,
            initialState: { pageSize: initialPageSize },
        },
        useGlobalFilter,
        useSortBy,
        usePagination,
        useRowSelect
    );

    const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
        page,
        rows,
        nextPage,
        previousPage,
        canNextPage,
        canPreviousPage,
        pageOptions,
        state,
        setGlobalFilter,
        prepareRow,
        setPageSize,
        gotoPage,
    } = tableInstance;

    const { globalFilter, pageIndex, pageSize } = state;
    const totalFiltered = rows.length;
    const startIdx = totalFiltered === 0 ? 0 : pageIndex * pageSize + 1;
    const endIdx = Math.min((pageIndex + 1) * pageSize, totalFiltered);

    return (
        <div className={`bg-white dark:bg-[#111111] rounded-xl overflow-hidden ${className}`}>
            {/* Top Toolbar */}
            {(title || showSearch || actionButton) && (
                <div className="px-4 py-3 border-b border-slate-200/80 dark:border-[#2f3336] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        {title && (
                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0 pr-3 border-r border-slate-200 dark:border-[#2f3336]">
                                {title}
                            </h4>
                        )}
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>Show</span>
                            <select
                                value={pageSize}
                                onChange={(e) => setPageSize(Number(e.target.value))}
                                className="h-8 bg-white dark:bg-[#16181c] border border-slate-200 dark:border-[#2f3336] rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 px-2 focus:border-primary-500 cursor-pointer outline-none"
                            >
                                {[10, 25, 50, 100].map((size) => (
                                    <option key={size} value={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                            <span>entries</span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {showSearch && <GlobalFilter filter={globalFilter} setFilter={setGlobalFilter} />}
                        {actionButton && <div>{actionButton}</div>}
                    </div>
                </div>
            )}

            {/* Native Responsive HTML Table (no flex width-crushing, no column overlap, scrolls only when needed) */}
            <div className="w-full overflow-x-auto">
                <table {...getTableProps()} className="w-full border-collapse text-left">
                    <thead>
                        {headerGroups.map((headerGroup) => {
                            const { key: hgKey, ...hgProps } = headerGroup.getHeaderGroupProps();
                            return (
                                <tr
                                    key={hgKey}
                                    {...hgProps}
                                    className="bg-slate-50/90 dark:bg-[#181a20] border-b border-slate-200/80 dark:border-[#2f3336]"
                                >
                                    {headerGroup.headers.map((column) => {
                                        const { key: colKey, ...colProps } = column.getHeaderProps(
                                            column.getSortByToggleProps()
                                        );
                                        return (
                                            <th
                                                key={colKey}
                                                {...colProps}
                                                className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 whitespace-nowrap select-none cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span>{column.render("Header")}</span>
                                                    <span className="inline-flex items-center shrink-0">
                                                        {column.isSorted ? (
                                                            column.isSortedDesc ? (
                                                                <Icon icon="ph:caret-down-fill" className="text-primary-500 text-xs" />
                                                            ) : (
                                                                <Icon icon="ph:caret-up-fill" className="text-primary-500 text-xs" />
                                                            )
                                                        ) : (
                                                            <Icon icon="ph:caret-up-down" className="text-slate-300 dark:text-slate-600 text-xs" />
                                                        )}
                                                    </span>
                                                </div>
                                            </th>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </thead>

                    <tbody
                        {...getTableBodyProps()}
                        className="divide-y divide-slate-100 dark:divide-[#24272b]"
                    >
                        {page.length > 0 ? (
                            page.map((row) => {
                                prepareRow(row);
                                const { key: rowKey, ...rowProps } = row.getRowProps();
                                return (
                                    <tr
                                        key={rowKey}
                                        {...rowProps}
                                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.025] transition-colors"
                                    >
                                        {row.cells.map((cell) => {
                                            const { key: cellKey, ...cellProps } = cell.getCellProps();
                                            return (
                                                <td
                                                    key={cellKey}
                                                    {...cellProps}
                                                    className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 align-middle"
                                                >
                                                    {cell.render("Cell")}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td
                                    colSpan={Math.max(1, memoColumns.length)}
                                    className="px-4 py-14 text-center"
                                >
                                    <div className="flex flex-col items-center justify-center gap-2.5 text-slate-400">
                                        <Icon icon="ph:table" className="w-12 h-12 opacity-50" />
                                        <span className="text-base font-medium opacity-50">
                                            {globalFilter ? "No matching records found" : "No records available"}
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Clean Pagination Footer */}
            {totalFiltered > 0 && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-[#2f3336] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        Showing <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx}–{endIdx}</span> of{" "}
                        <span className="font-medium text-slate-700 dark:text-slate-200">{totalFiltered}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
                            Page <span className="font-medium text-slate-800 dark:text-slate-100">{pageIndex + 1}</span> of{" "}
                            <span className="font-medium text-slate-800 dark:text-slate-100">{Math.max(1, pageOptions.length)}</span>
                        </span>

                        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#2f3336] divide-x divide-slate-200 dark:divide-[#2f3336] overflow-hidden">
                            <button
                                type="button"
                                onClick={() => gotoPage(0)}
                                disabled={!canPreviousPage}
                                className="h-8 w-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                title="First page"
                            >
                                <Icon icon="ph:caret-double-left" className="text-xs" />
                            </button>
                            <button
                                type="button"
                                onClick={() => previousPage()}
                                disabled={!canPreviousPage}
                                className="h-8 w-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                title="Previous page"
                            >
                                <Icon icon="ph:caret-left" className="text-xs" />
                            </button>
                            <button
                                type="button"
                                onClick={() => nextPage()}
                                disabled={!canNextPage}
                                className="h-8 w-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                title="Next page"
                            >
                                <Icon icon="ph:caret-right" className="text-xs" />
                            </button>
                            <button
                                type="button"
                                onClick={() => gotoPage(pageOptions.length - 1)}
                                disabled={!canNextPage}
                                className="h-8 w-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                title="Last page"
                            >
                                <Icon icon="ph:caret-double-right" className="text-xs" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DataTable;
