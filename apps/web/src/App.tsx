import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "./api";
import { Shell } from "./Shell";
import { FocusPage } from "./pages/FocusPage";
import { GoalsPage } from "./pages/GoalsPage";
import { HabitsPage } from "./pages/HabitsPage";
import { InsightsPage } from "./pages/InsightsPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TasksPage } from "./pages/TasksPage";
import { TodayPage } from "./pages/TodayPage";
import { CaptureModal } from "./components/CaptureModal";

export function App() {
  const [openCount, setOpenCount] = useState(0);
  const [connected, setConnected] = useState(true);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const navigate = useNavigate();

  const refreshMeta = async () => {
    try {
      const data = await api<{ openCount: number }>("/api/tasks?filter=open");
      setOpenCount(data.openCount);
      setConnected(true);
    } catch {
      setConnected(false);
    }
  };

  useEffect(() => {
    void refreshMeta();
    const es = new EventSource(
      `/api/events${localStorage.getItem("mehub_access_token") ? `?token=${encodeURIComponent(localStorage.getItem("mehub_access_token")!)}` : ""}`,
    );
    es.addEventListener("change", () => {
      setTick((t) => t + 1);
      void refreshMeta();
    });
    es.onerror = () => setConnected(false);
    es.onopen = () => setConnected(true);
    return () => es.close();
  }, []);

  return (
    <>
      <Shell
        openCount={openCount}
        connected={connected}
        onCapture={() => setCaptureOpen(true)}
        onSettings={() => navigate("/settings")}
      >
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          <Route path="/today" element={<TodayPage reloadKey={tick} />} />
          <Route path="/goals" element={<GoalsPage reloadKey={tick} />} />
          <Route path="/tasks" element={<TasksPage reloadKey={tick} onChanged={refreshMeta} />} />
          <Route path="/habits" element={<HabitsPage reloadKey={tick} />} />
          <Route path="/insights" element={<InsightsPage reloadKey={tick} />} />
          <Route path="/focus" element={<FocusPage reloadKey={tick} />} />
          <Route path="/review" element={<ReviewPage reloadKey={tick} />} />
          <Route path="/settings" element={<SettingsPage connected={connected} />} />
        </Routes>
      </Shell>
      {captureOpen && (
        <CaptureModal
          onClose={() => setCaptureOpen(false)}
          onCreated={() => {
            setCaptureOpen(false);
            setTick((t) => t + 1);
            void refreshMeta();
          }}
        />
      )}
    </>
  );
}
