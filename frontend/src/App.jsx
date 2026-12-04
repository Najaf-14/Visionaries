import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import MainLayout from "./components/layout/MainLayout";
import Loader from "./components/common/Loader";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Messages = lazy(() => import("./pages/Messages"));
const ReliefPlan = lazy(() => import("./pages/ReliefPlan"));
const Shelter = lazy(() => import("./pages/Shelter"));
const Food = lazy(() => import("./pages/Food"));
const Transport = lazy(() => import("./pages/Transport"));
const Medical = lazy(() => import("./pages/Medical"));
const Budget = lazy(() => import("./pages/Budget"));
const VolunteerShifts = lazy(() => import("./pages/VolunteerShifts"));
const ExecutionTrace = lazy(() => import("./pages/ExecutionTrace"));
const Conflicts = lazy(() => import("./pages/Conflicts"));
const Settings = lazy(() => import("./pages/Settings"));

function PageSlot({ component: Page }) {
  return (
    <Suspense fallback={<Loader message="Opening workspace…" />}>
      <Page />
    </Suspense>
  );
}

function App() {
  return (
    <AppProvider>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<PageSlot component={Dashboard} />} />
          <Route path="messages" element={<PageSlot component={Messages} />} />
          <Route path="relief-plan" element={<PageSlot component={ReliefPlan} />} />
          <Route path="shelter" element={<PageSlot component={Shelter} />} />
          <Route path="food" element={<PageSlot component={Food} />} />
          <Route path="transport" element={<PageSlot component={Transport} />} />
          <Route path="medical" element={<PageSlot component={Medical} />} />
          <Route path="budget" element={<PageSlot component={Budget} />} />
          <Route path="volunteers" element={<PageSlot component={VolunteerShifts} />} />
          <Route path="execution-trace" element={<PageSlot component={ExecutionTrace} />} />
          <Route path="conflicts" element={<PageSlot component={Conflicts} />} />
          <Route path="settings" element={<PageSlot component={Settings} />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;
