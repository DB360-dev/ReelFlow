import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppLayout() {
  return (
    <div className="rf-root">
      <Sidebar />
      <div className="rf-main">
        <Topbar />
        <Outlet />
      </div>
    </div>
  );
}
