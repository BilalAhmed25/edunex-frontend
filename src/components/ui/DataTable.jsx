import React, { useMemo } from "react";
import { useTable, useSortBy, useGlobalFilter, usePagination, useRowSelect, useResizeColumns, useFlexLayout } from "react-table";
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
                <Icon icon="ph:magnifying-glass-bold" className="text-slate-400 text-sm" />
            </div>
            <input
                type="text"
                value={value || ""}
                onChange={onChange}
                placeholder="Search records..."
                className="block w-full h-9 rounded-lg border border-slate-200 dark:border-[#2f3336] ps-9 pe-8 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 bg-slate-50/70 dark:bg-[#111111] focus:bg-white dark:focus:bg-[#111111] transition-all text-xs outline-none"
            />
            {value && (
                <button
                    type="button"
                    onClick={clear}
                    className="absolute inset-y-0 right-0 pe-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title="Clear search"
                >
                    <Icon icon="ph:x-bold" className="text-xs" />
                </button>
            )}
        </div>
    );
};

const DataTable = ({ columns, data, title, pageSize: initialPageSize = 10, showSearch = true, actionButton }) => {
    const defaultColumn = useMemo(
        () => ({
            minWidth: 30,
            width: 150,
            maxWidth: 400,
        }),
        []
    );

    const tableInstance = useTable(
        {
            columns: useMemo(() => columns, [columns]),
            data: useMemo(() => data, [data]),
            initialState: { pageSize: initialPageSize },
            defaultColumn,
        },
        useGlobalFilter,
        useSortBy,
        usePagination,
        useRowSelect,
        useResizeColumns,
        useFlexLayout
    );

    const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
        page,
        nextPage,
        previousPage,
        canNextPage,
        canPreviousPage,
        pageOptions,
        state,
        setGlobalFilter,
        prepareRow,
        setPageSize,
        gotoPage
    } = tableInstance;

    const { globalFilter, pageIndex, pageSize } = state;

    return (
        <div className="bg-white dark:bg-[#16181c] rounded-2xl overflow-hidden transition-all">
            {/* Header Section */}
            {(title || showSearch || actionButton) && (
                <div className="px-4 py-3 border-b border-slate-100 dark:border-[#2f3336] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        {title && (
                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0 pr-3 border-r border-slate-200 dark:border-[#2f3336]">
                                {title}
                            </h4>
                        )}
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Show</span>
                            <select
                                value={pageSize}
                                onChange={e => setPageSize(Number(e.target.value))}
                                className="h-8 bg-slate-50/70 dark:bg-[#111111] border border-slate-200 dark:border-[#2f3336] rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 px-2 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 cursor-pointer outline-none transition-colors"
                            >
                                {[10, 25, 50, 100].map(size => (
                                    <option key={size} value={size}>{size}</option>
                                ))}
                            </select>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                of <strong className="font-semibold text-slate-700 dark:text-slate-200">{data?.length || 0}</strong>
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 items-center">
                        {showSearch && <GlobalFilter filter={globalFilter} setFilter={setGlobalFilter} />}
                        {actionButton && <div>{actionButton}</div>}
                    </div>
                </div>
            )}

            {/* Table Body */}
            <div className="overflow-x-auto">
                <div className="w-full block align-middle" {...getTableProps()}>
                    <div className="bg-slate-50/90 dark:bg-[#1a1c22] border-b border-slate-200/80 dark:border-[#2f3336]">
                        {headerGroups.map((headerGroup) => {
                            const { key, ...getHeaderGroupProps } = headerGroup.getHeaderGroupProps({ style: { width: '99%' } });
                            return (
                                <div key={key} {...getHeaderGroupProps} className="flex">
                                    {headerGroup.headers.map((column) => {
                                        const { key: colKey, ...getHeaderProps } = column.getHeaderProps({
                                            style: { ...column.getHeaderProps().style, flexGrow: 1 },
                                            className: "px-6 py-3 text-left justify-start text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 select-none group relative flex items-center overflow-visible hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                                        });
                                        return (
                                            <div key={colKey} {...getHeaderProps}>
                                                <div {...column.getSortByToggleProps()} className="flex items-center justify-between text-left gap-2 w-full">
                                                    <span className="text-left truncate">{column.render("Header")}</span>
                                                    <span className="flex flex-col shrink-0">
                                                        {column.isSorted ? (
                                                            column.isSortedDesc ?
                                                                <Icon icon="ph:caret-down-fill" className="text-primary-500" /> :
                                                                <Icon icon="ph:caret-up-fill" className="text-primary-500" />
                                                        ) : (
                                                            <Icon icon="ph:caret-up-down" className="text-slate-300 dark:text-slate-600 transition-opacity" />
                                                        )}
                                                    </span>
                                                </div>

                                                {/* Column Resizer */}
                                                <div
                                                    {...column.getResizerProps()}
                                                    className={`absolute -right-[1px] top-0 h-full w-1.5 cursor-col-resize select-none touch-none z-50 transition-all ${column.isResizing ? "bg-primary-500 opacity-100" : "bg-primary-500/50 opacity-0 group-hover:opacity-100"}`}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-[#2f3336]" {...getTableBodyProps()}>
                        {page.length > 0 ? page.map((row) => {
                            prepareRow(row);
                            const { key, ...getRowProps } = row.getRowProps({ style: { width: '100%' } });
                            return (
                                <div key={key} {...getRowProps} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.03] transition-colors flex border-b dark:border-[#2f3336]">
                                    {row.cells.map((cell) => {
                                        const { key: cellKey, ...restCellProps } = cell.getCellProps({ style: { ...cell.getCellProps().style, flexGrow: 1 } });
                                        return (
                                            <div key={cellKey} {...restCellProps} className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300 align-middle flex items-center">
                                                {cell.render("Cell")}
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        }) : (
                            <div className="px-6 py-20 text-center w-full">
                                <div className="flex flex-col items-center justify-center space-y-3 opacity-40">
                                    <Icon icon="ph:database-light" className="text-6xl text-slate-300 dark:text-slate-600" />
                                    <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                        {globalFilter ? "No matches found for your search" : "No results found"}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Pagination & Row Control Footer */}
            {data.length > 0 && (
                <div className="px-6 pt-5 pb-4 bg-white dark:bg-[#16181c] border-t border-slate-100 dark:border-[#2f3336] space-y-4 lg:space-y-0 lg:flex lg:items-center lg:justify-between">
                    {/* Left: Row Count Dropdown */}
                    <div className="flex items-center gap-3">
                        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                            Total <span className="text-slate-800 dark:text-slate-200">{data.length}</span> entries
                        </p>
                    </div>

                    {/* Right: Navigation Controls */}
                    <div className="flex flex-wrap items-center gap-4">
                        {/* Page Numbers Info */}
                        <div className="flex items-center gap-2 px-3 py-2.5 bg-slate-50 dark:bg-[#111111] rounded-lg">
                            <span className="text-xs font-bold text-slate-400">Page</span>
                            <span className="text-sm font-bold text-primary-600 dark:text-primary-400">{pageIndex + 1}</span>
                            <span className="text-xs text-slate-300">of</span>
                            <span className="text-sm font-bold text-slate-500">{pageOptions.length}</span>
                        </div>

                        {/* Navigation Buttons */}
                        <div className="flex items-center bg-slate-50 dark:bg-[#111111] p-1 rounded-lg">
                            <button
                                className={`p-2 rounded-lg transition-all ${!canPreviousPage ? "text-slate-300 dark:text-slate-700 cursor-not-allowed" : "text-slate-600 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm"}`}
                                onClick={() => gotoPage(0)}
                                disabled={!canPreviousPage}
                            >
                                <Icon icon="ph:caret-double-left-bold" className="text-lg" />
                            </button>
                            <button
                                className={`p-2 rounded-lg transition-all ${!canPreviousPage ? "text-slate-300 dark:text-slate-700 cursor-not-allowed" : "text-slate-600 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm"}`}
                                onClick={() => previousPage()}
                                disabled={!canPreviousPage}
                            >
                                <Icon icon="ph:caret-left-bold" className="text-lg" />
                            </button>
                            <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700 mx-1"></div>
                            <button
                                className={`p-2 rounded-lg transition-all ${!canNextPage ? "text-slate-300 dark:text-slate-700 cursor-not-allowed" : "text-slate-600 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm"}`}
                                onClick={() => nextPage()}
                                disabled={!canNextPage}
                            >
                                <Icon icon="ph:caret-right-bold" className="text-lg" />
                            </button>
                            <button
                                className={`p-2 rounded-lg transition-all ${!canNextPage ? "text-slate-300 dark:text-slate-700 cursor-not-allowed" : "text-slate-600 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm"}`}
                                onClick={() => gotoPage(pageOptions.length - 1)}
                                disabled={!canNextPage}
                            >
                                <Icon icon="ph:caret-double-right-bold" className="text-lg" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DataTable;