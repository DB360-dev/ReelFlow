import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAutomationContext } from "../../context/AutomationContext";

export default function AppLayout() {
  const { running, generatingIdeas } = useAutomationContext();

  return (
    <div className="rf-root">
      <Sidebar />
      <div className="rf-main">
        <Topbar automationRunning={running || generatingIdeas} />
        <Outlet />
      </div>
    </div>
  );
}
