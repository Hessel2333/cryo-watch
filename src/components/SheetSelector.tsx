import { FileQuestion } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAnalysis } from "@/app/AnalysisProvider"

export function SheetSelector() {
  const { parseResult, selectSheet, isLoading } = useAnalysis()
  if (!parseResult?.requiresSheetSelection) return null

  return (
    <div className="flex w-full max-w-xl flex-col gap-5">
      <Alert>
        <FileQuestion />
        <AlertTitle>未找到【补充记录】</AlertTitle>
        <AlertDescription>请选择需要解析的工作表。一次只会读取所选工作表。</AlertDescription>
      </Alert>
      <Select disabled={isLoading} onValueChange={(value) => void selectSheet(value)}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="选择工作表" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {parseResult.sheetNames.map((sheetName) => (
              <SelectItem key={sheetName} value={sheetName}>
                {sheetName}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
