import Dashboard from "./Dashboard";
import { ThemeProvider } from "./kitShim";

export default function App() {
  return (
    <ThemeProvider>
      <Dashboard />
    </ThemeProvider>
  );
}
