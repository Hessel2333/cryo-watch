import { useMemo, useState } from "react"
import { ArrowUpDown, Database } from "lucide-react"
import { useSearchParams } from "react-router-dom"
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table"
import { useAnalysis } from "@/app/AnalysisProvider"
import { Panel } from "@/components/Panel"
import { PageHeader } from "@/components/PageHeader"
import { OperatorTags } from "@/components/OperatorTags"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate, formatNumber } from "@/lib/dateUtils"
import { formatRawCellValue } from "@/lib/rawValueFormatter"
import type { CryogenRecord } from "@/types/cryogen"

const EMPTY_RECORDS: CryogenRecord[] = []

export function RawDataView() {
  const { analysis } = useAnalysis()
  const [searchParams] = useSearchParams()
  const initialRow = Number(searchParams.get("row")) || null
  const [query, setQuery] = useState("")
  const [issueFilter, setIssueFilter] = useState<"all" | "issues" | "clean">("all")
  const [sorting, setSorting] = useState<SortingState>([{ id: "rowIndex", desc: false }])
  const [selectedRowIndex, setSelectedRowIndex] = useState<number | null>(initialRow)
  const records = analysis?.records ?? EMPTY_RECORDS

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return records.filter((record) => {
      if (issueFilter === "issues" && !record.issues.length) return false
      if (issueFilter === "clean" && record.issues.length) return false
      if (!normalized) return true
      const haystack = [
        record.rowIndex,
        formatDate(record.date),
        record.cryogenType,
        record.operator,
        record.remark,
        ...record.issues.map((issue) => issue.message),
      ]
        .join(" ")
        .toLowerCase()
      return haystack.includes(normalized)
    })
  }, [issueFilter, query, records])

  const columns = useMemo<ColumnDef<CryogenRecord>[]>(
    () => [
      {
        accessorKey: "rowIndex",
        header: ({ column }) => <SortButton label="原始行" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />,
        cell: ({ row }) => <span className="font-medium tabular-nums">{row.original.rowIndex}</span>,
      },
      {
        id: "date",
        accessorFn: (record) => record.date?.getTime() ?? 0,
        header: ({ column }) => <SortButton label="日期" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} />,
        cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.date)}</span>,
      },
      {
        accessorKey: "cryogenType",
        header: "类型",
        cell: ({ row }) => (
          <Badge variant="outline" className={row.original.cryogenType === "helium" ? "border-helium/20 bg-helium-soft text-helium" : "border-nitrogen/20 bg-nitrogen-soft text-nitrogen"}>
            {row.original.cryogenType === "helium" ? "液氦" : row.original.cryogenType === "nitrogen" ? "液氮" : "未识别"}
          </Badge>
        ),
      },
      { accessorKey: "beforePercent", header: "补充前", cell: ({ row }) => <NumberCell value={row.original.beforePercent} suffix="%" /> },
      { accessorKey: "afterPercent", header: "补充后", cell: ({ row }) => <NumberCell value={row.original.afterPercent} suffix="%" /> },
      { accessorKey: "stableAfterPercent", header: "稳定后", cell: ({ row }) => <NumberCell value={row.original.stableAfterPercent} suffix="%" /> },
      { accessorKey: "heliumPercent", header: "液氦", cell: ({ row }) => <NumberCell value={row.original.heliumPercent} suffix="%" /> },
      { accessorKey: "durationMinutes", header: "耗时", cell: ({ row }) => <NumberCell value={row.original.durationMinutes} suffix=" min" /> },
      { accessorKey: "refillAmountPercent", header: "补充量", cell: ({ row }) => <NumberCell value={row.original.refillAmountPercent} suffix="%" /> },
      {
        id: "issues",
        header: "数据状态",
        cell: ({ row }) =>
          row.original.issues.length ? <Badge variant="destructive">{row.original.issues.length} 项</Badge> : <Badge variant="secondary">正常</Badge>,
      },
    ],
    [],
  )

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  const selected = records.find((record) => record.rowIndex === selectedRowIndex) ?? null

  if (!analysis) return null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="原始数据" description="查看清洗后的字段、原始行号和每一项数据问题。" />

      <div className="flex flex-col gap-3 rounded-2xl bg-card/94 p-3 shadow-[0_1px_2px_rgb(35_45_65/0.035),0_8px_24px_rgb(35_45_65/0.05)] md:flex-row">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索日期、人员、备注、问题或行号" className="min-w-0 flex-1" />
        <Select value={issueFilter} onValueChange={(value) => setIssueFilter(value as typeof issueFilter)}>
          <SelectTrigger className="w-full md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>
            <SelectItem value="all">全部记录</SelectItem>
            <SelectItem value="issues">仅异常记录</SelectItem>
            <SelectItem value="clean">仅正常记录</SelectItem>
          </SelectGroup></SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title={`清洗后数据（${rows.length}）`} description="点击行可查看完整原始单元格值。">
          <div className="max-h-[680px] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} className="whitespace-nowrap">
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={selectedRowIndex === row.original.rowIndex ? "selected" : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelectedRowIndex(row.original.rowIndex)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Panel>
        <RawRecordDetail record={selected} />
      </div>
    </div>
  )
}

function SortButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      {label}
      <ArrowUpDown data-icon="inline-end" />
    </Button>
  )
}

function NumberCell({ value, suffix }: { value: number | null; suffix: string }) {
  return <span className="tabular-nums">{value === null ? "-" : `${formatNumber(value, 1)}${suffix}`}</span>
}

function RawRecordDetail({ record }: { record: CryogenRecord | null }) {
  if (!record) {
    return (
      <Panel title="原始行详情">
        <div className="flex flex-col items-center gap-3 py-20 text-center text-sm text-muted-foreground">
          <Database className="size-5" />
          选择一条记录查看原始值
        </div>
      </Panel>
    )
  }
  return (
    <Panel title={`原始行 ${record.rowIndex}`} description={`${formatDate(record.date)} · ${record.issues.length} 项数据问题`}>
      <div className="flex max-h-[620px] flex-col gap-4 overflow-auto">
        {record.issues.length ? (
          <div className="flex flex-col gap-2">
            {record.issues.map((issue) => (
              <div key={issue.id} className="rounded-md bg-critical-soft px-3 py-2 text-xs leading-5 text-critical">
                {issue.message}{issue.excludedFromAnalysis ? "（已排除对应计算）" : ""}
              </div>
            ))}
          </div>
        ) : null}
        <dl className="flex flex-col gap-2">
          {Object.entries(record.raw).map(([key, value]) => (
            <div key={key} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-b pb-2 text-xs last:border-b-0">
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="break-words text-right tabular-nums">
                {/操作人员|操作人|维护人/.test(key.replace(/\s/g, ""))
                  ? <OperatorTags value={record.operator ?? (typeof value === "string" ? value : null)} align="end" />
                  : formatRawCellValue(key, value, record)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  )
}
