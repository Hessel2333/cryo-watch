import { lazy, Suspense } from "react"
import { HashRouter, Navigate, Route, Routes } from "react-router-dom"
import { AnalysisProvider, useAnalysis } from "@/app/AnalysisProvider"
import { AppShell } from "@/app/AppShell"
import { WelcomeScreen } from "@/app/WelcomeScreen"
import { Toaster } from "@/components/ui/sonner"
import { Skeleton } from "@/components/ui/skeleton"
import { TooltipProvider } from "@/components/ui/tooltip"

const Dashboard = lazy(() => import("@/views/Dashboard").then((module) => ({ default: module.Dashboard })))
const HeliumAnalysis = lazy(() => import("@/views/HeliumAnalysis").then((module) => ({ default: module.HeliumAnalysis })))
const NitrogenAnalysis = lazy(() => import("@/views/NitrogenAnalysis").then((module) => ({ default: module.NitrogenAnalysis })))
const MultidimensionalAnalysis = lazy(() => import("@/views/MultidimensionalAnalysis").then((module) => ({ default: module.MultidimensionalAnalysis })))
const AnomalyReview = lazy(() => import("@/views/AnomalyReview").then((module) => ({ default: module.AnomalyReview })))
const RawDataView = lazy(() => import("@/views/RawDataView").then((module) => ({ default: module.RawDataView })))
const OperatorDetail = lazy(() => import("@/views/OperatorDetail").then((module) => ({ default: module.OperatorDetail })))

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-label="正在加载分析页面">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-36 rounded-lg" />)}
      </div>
      <Skeleton className="h-96 rounded-lg" />
    </div>
  )
}

function AppContent() {
  const { analysis } = useAnalysis()
  if (!analysis) return <WelcomeScreen />
  return (
    <div className="analysis-reveal">
      <AppShell>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/helium" element={<HeliumAnalysis />} />
            <Route path="/nitrogen" element={<NitrogenAnalysis />} />
            <Route path="/dimensions" element={<MultidimensionalAnalysis />} />
            <Route path="/anomalies" element={<AnomalyReview />} />
            <Route path="/data" element={<RawDataView />} />
            <Route path="/people/:name" element={<OperatorDetail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </div>
  )
}

export default function App() {
  return (
    <AnalysisProvider>
      <TooltipProvider>
        <HashRouter>
          <AppContent />
        </HashRouter>
        <Toaster />
      </TooltipProvider>
    </AnalysisProvider>
  )
}
