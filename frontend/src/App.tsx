
import { useState } from "react";

import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Predictions from "./pages/Predictions";
import CSVUpload from "./pages/CSVUpload";
import History from "./pages/History";
import Simulator from "./pages/Simulator";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <div className="flex min-h-screen">
      <Sidebar
        activePage={activePage}
        onPageChange={setActivePage}
      />

      {activePage === "Dashboard" && <Dashboard />}
      {activePage === "Customers" && <Customers />}
      {activePage === "Predictions" && <Predictions />}
      {activePage === "CSV Upload" && <CSVUpload />}
      {activePage === "History" && <History />}
      {activePage === "Simulator" && <Simulator />}
    </div>
  );
}

export default App;
